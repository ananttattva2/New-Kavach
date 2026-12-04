import { isValidObjectId, Types } from "mongoose";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { connectToDatabase } from "@/lib/mongodb";
import { PIBO_CERTIFICATE_TYPES } from "@/config/pibo-registration";
import PiboRegistration from "@/models/PiboRegistration";
import PiboRegistrationFile from "@/models/PiboRegistrationFile";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const MSME_DOCUMENT_KEY = /^msme-[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
const CONSENT_DOCUMENT_KEY = /^(cte|cto)-[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

type RouteContext = { params: Promise<{ registrationId: string; documentKey: string }> };

function isAllowedDocumentKey(documentKey: string) {
  return PIBO_CERTIFICATE_TYPES.some((certificate) => certificate.id === documentKey)
    || MSME_DOCUMENT_KEY.test(documentKey)
    || CONSENT_DOCUMENT_KEY.test(documentKey);
}

export async function GET(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to view this file." }, { status: 401 });
  }
  if (!hasPermission(session.permissions, "clients.view")) {
    return NextResponse.json({ error: "You do not have permission to view client documents." }, { status: 403 });
  }

  const { registrationId, documentKey } = await params;
  const fileId = new URL(request.url).searchParams.get("fileId");
  if (
    !isValidObjectId(registrationId)
    || !isAllowedDocumentKey(documentKey)
    || !fileId
    || !isValidObjectId(fileId)
  ) {
    return NextResponse.json({ error: "This file could not be found." }, { status: 404 });
  }

  try {
    await connectToDatabase();
    const file = await PiboRegistrationFile.findOne({
      _id: fileId,
      registrationId,
      ...clientVisibilityFilter(session.role, session.sub),
      documentKey,
    }).select("+data");
    if (!file) {
      return NextResponse.json({ error: "This file could not be found." }, { status: 404 });
    }

    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
        "Content-Length": String(file.size),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("PIBO document read failed:", error);
    return NextResponse.json({ error: "We could not open this file." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to upload this file." }, { status: 401 });
  }
  if (!hasPermission(session.permissions, "clients.manage")) {
    return NextResponse.json({ error: "You do not have permission to upload client documents." }, { status: 403 });
  }

  const { registrationId, documentKey } = await params;
  if (!isValidObjectId(registrationId) || !isAllowedDocumentKey(documentKey)) {
    return NextResponse.json({ error: "This upload destination is not available." }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose a PDF, JPG, or PNG file and try again." }, { status: 400 });
  }

  const upload = formData.get("file");
  if (!(upload instanceof File) || upload.size === 0) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (upload.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Each document must be 10 MB or smaller." }, { status: 413 });
  }
  if (!ALLOWED_FILE_TYPES.has(upload.type.toLowerCase())) {
    return NextResponse.json({ error: "Only PDF, JPG, and PNG files are supported." }, { status: 415 });
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({
      _id: registrationId,
      ...clientVisibilityFilter(session.role, session.sub),
    }).select("_id");
    if (!registration) {
      return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
    }

    const fileName = upload.name
      .replace(/[\\/\r\n"]/g, "_")
      .trim()
      .slice(-180) || "document";
    const file = await PiboRegistrationFile.create({
      registrationId: new Types.ObjectId(registrationId),
      createdBy: session.sub,
      documentKey,
      fileName,
      contentType: upload.type.toLowerCase(),
      size: upload.size,
      data: Buffer.from(await upload.arrayBuffer()),
    });

    return NextResponse.json({
      fileId: file.id,
      fileName: file.fileName,
      size: file.size,
      contentType: file.contentType,
    }, { status: 201 });
  } catch (error) {
    console.error("PIBO document upload failed:", error);
    return NextResponse.json({ error: "We could not store this file. Please try again." }, { status: 500 });
  }
}
