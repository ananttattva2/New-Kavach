import { isValidObjectId, Types } from "mongoose";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import type { UserRole } from "@/lib/roles";
import { connectToDatabase } from "@/lib/mongodb";
import PiboRegistration from "@/models/PiboRegistration";
import PiboRegistrationFile from "@/models/PiboRegistrationFile";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_KEY = /^(product|component|excel|cto|audit)-([a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})$/i;
const IMAGE_OR_PDF_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const EXCEL_TYPES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
]);

type RouteContext = { params: Promise<{ registrationId: string; plantId: string; fileKey: string }> };

function documentKey(plantId: string, fileKey: string) {
  return `product-compliance:${plantId}:${fileKey}`;
}

async function ownedPlant(registrationId: string, plantId: string, role: UserRole, userId: string) {
  const registration = await PiboRegistration.findOne({ _id: registrationId, ...clientVisibilityFilter(role, userId) });
  const exists = registration?.consents && [...registration.consents.cteDetails, ...registration.consents.ctoDetails]
    .some((plant) => plant.id === plantId);
  return exists ? registration : null;
}

export async function GET(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to view this file." }, { status: 401 });
  if (!hasPermission(session.permissions, "audits.view")) {
    return NextResponse.json({ error: "You do not have permission to view audit files." }, { status: 403 });
  }

  const { registrationId, plantId, fileKey } = await params;
  const fileId = new URL(request.url).searchParams.get("fileId");
  if (!isValidObjectId(registrationId) || !fileId || !isValidObjectId(fileId) || !FILE_KEY.test(fileKey)) {
    return NextResponse.json({ error: "This file could not be found." }, { status: 404 });
  }

  try {
    await connectToDatabase();
    if (!await ownedPlant(registrationId, plantId, session.role, session.sub)) {
      return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });
    }
    const file = await PiboRegistrationFile.findOne({
      _id: fileId,
      registrationId,
      ...clientVisibilityFilter(session.role, session.sub),
      documentKey: documentKey(plantId, fileKey),
    }).select("+data");
    if (!file) return NextResponse.json({ error: "This file could not be found." }, { status: 404 });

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
    console.error("Product compliance file read failed:", error);
    return NextResponse.json({ error: "We could not open this file." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to upload this file." }, { status: 401 });
  if (!hasPermission(session.permissions, "audits.manage")) {
    return NextResponse.json({ error: "You do not have permission to upload audit files." }, { status: 403 });
  }

  const { registrationId, plantId, fileKey } = await params;
  const keyMatch = FILE_KEY.exec(fileKey);
  if (!isValidObjectId(registrationId) || !keyMatch) {
    return NextResponse.json({ error: "This upload destination is not available." }, { status: 404 });
  }

  const formData = await request.formData().catch(() => null);
  const upload = formData?.get("file");
  if (!(upload instanceof File) || upload.size === 0) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (upload.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Each file must be 10 MB or smaller." }, { status: 413 });
  }

  const kind = keyMatch[1].toLowerCase();
  const contentType = upload.type.toLowerCase();
  const allowed = kind === "excel" ? EXCEL_TYPES.has(contentType) : IMAGE_OR_PDF_TYPES.has(contentType);
  if (!allowed) {
    return NextResponse.json({
      error: kind === "excel" ? "Only XLSX and XLS workbooks are supported." : "Only JPG, PNG, WebP, and PDF files are supported.",
    }, { status: 415 });
  }

  try {
    await connectToDatabase();
    const registration = await ownedPlant(registrationId, plantId, session.role, session.sub);
    if (!registration) return NextResponse.json({ error: "This plant audit could not be found." }, { status: 404 });

    const safeName = upload.name.replace(/[\\/\r\n"]/g, "_").trim().slice(-180) || "attachment";
    const key = documentKey(plantId, fileKey);
    const file = await PiboRegistrationFile.create({
      registrationId: new Types.ObjectId(registrationId),
      createdBy: session.sub,
      documentKey: key,
      fileName: safeName,
      contentType,
      size: upload.size,
      data: Buffer.from(await upload.arrayBuffer()),
    });

    if (kind === "excel") {
      const imports = [...(registration.productComplianceImports?.[plantId] ?? []), {
        id: keyMatch[2],
        fileId: file.id,
        fileName: file.fileName,
        contentType: file.contentType,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      }];
      await PiboRegistration.collection.updateOne(
        { _id: registration._id, ...clientVisibilityFilter(session.role, session.sub) },
        {
          $set: {
            [`productComplianceImports.${plantId}`]: imports,
            updatedAt: new Date(),
          },
        },
      );
    } else {
      await PiboRegistrationFile.deleteMany({
        registrationId: registration._id,
        ...clientVisibilityFilter(session.role, session.sub),
        documentKey: key,
        _id: { $ne: file._id },
      });
    }

    return NextResponse.json({
      fileId: file.id,
      fileName: file.fileName,
      contentType: file.contentType,
      size: file.size,
      fileKey,
    }, { status: 201 });
  } catch (error) {
    console.error("Product compliance file upload failed:", error);
    return NextResponse.json({ error: "We could not store this file. Please try again." }, { status: 500 });
  }
}
