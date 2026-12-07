import { isValidObjectId, Types } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { clientVisibilityFilter, hasPermission } from "@/lib/permissions";
import { isDuplicateKeyError, normalizeCompanyName } from "@/lib/company-identity";
import { connectToDatabase } from "@/lib/mongodb";
import {
  piboAddressSchema,
  piboBasicInfoSchema,
  piboConsentSchema,
  piboDocumentsSchema,
} from "@/lib/pibo-registration-validation";
import type { PiboConsentData, PiboDocumentsData } from "@/config/pibo-registration";
import PiboRegistration from "@/models/PiboRegistration";
import PiboRegistrationFile from "@/models/PiboRegistrationFile";

const updateRegistrationSchema = z.discriminatedUnion("section", [
  z.object({ section: z.literal("basic"), data: piboBasicInfoSchema }),
  z.object({ section: z.literal("address"), data: piboAddressSchema }),
  z.object({ section: z.literal("documents"), data: piboDocumentsSchema }),
  z.object({ section: z.literal("consents"), data: piboConsentSchema, submitClient: z.boolean().optional() }),
]);

type RouteContext = { params: Promise<{ registrationId: string }> };

function invalidRegistrationId(registrationId: string) {
  return !isValidObjectId(registrationId);
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to delete this registration." }, { status: 401 });
  }
  if (!hasPermission(session.permissions, "clients.manage")) {
    return NextResponse.json({ error: "You do not have permission to delete client registrations." }, { status: 403 });
  }

  const { registrationId } = await params;
  if (invalidRegistrationId(registrationId)) {
    return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
  }

  const visibility = clientVisibilityFilter(session.role, session.sub);
  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOneAndDelete({
      _id: registrationId,
      ...visibility,
      wasteModule: { $in: ["plastic-waste", null] },
    }).select("_id").lean();

    if (!registration && await PiboRegistration.exists({ _id: registrationId })) {
      return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
    }

    // Keep cleanup retryable if deletion succeeded but removing the files failed.
    await PiboRegistrationFile.deleteMany({ registrationId, ...visibility });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("PIBO registration deletion failed:", error);
    return NextResponse.json({ error: "Could not finish deleting this registration. Please retry." }, { status: 500 });
  }
}

function getReferencedFileIds(documents: PiboDocumentsData, consents: PiboConsentData | null) {
  return [...new Set([
    ...documents.certificates.map((certificate) => certificate.fileId),
    ...documents.msmeDetails.map((row) => row.fileId),
    ...(consents?.cteDetails.map((row) => row.fileId) ?? []),
    ...(consents?.ctoDetails.map((row) => row.fileId) ?? []),
  ].filter(Boolean))];
}

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to view this registration." }, { status: 401 });
  }
  if (!hasPermission(session.permissions, "clients.view")) {
    return NextResponse.json({ error: "You do not have permission to view client registrations." }, { status: 403 });
  }

  const { registrationId } = await params;
  if (invalidRegistrationId(registrationId)) {
    return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({
      _id: registrationId,
      ...clientVisibilityFilter(session.role, session.sub),
    });
    if (!registration) {
      return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
    }

    const files = await PiboRegistrationFile.find({
      registrationId: new Types.ObjectId(registrationId),
      ...clientVisibilityFilter(session.role, session.sub),
    }).select("_id documentKey fileName size").lean();
    const fileById = new Map(files.map((file) => [String(file._id), file]));
    const documents = registration.documents;
    const consents = registration.consents;

    return NextResponse.json({
      registrationId: registration.id,
      basicInfo: registration.basicInfo,
      address: registration.address,
      documents: {
        certificates: documents.certificates.map((certificate) => ({
          ...certificate,
          fileName: fileById.get(certificate.fileId)?.fileName ?? "",
        })),
        msmeDetails: documents.msmeDetails.map((row) => ({
          ...row,
          fileName: fileById.get(row.fileId)?.fileName ?? "",
        })),
      },
      consents: consents
        ? {
            ...consents,
            cteDetails: consents.cteDetails.map((row) => ({
              ...row,
              fileName: fileById.get(row.fileId)?.fileName ?? "",
            })),
            ctoDetails: consents.ctoDetails.map((row) => ({
              ...row,
              fileName: fileById.get(row.fileId)?.fileName ?? "",
            })),
          }
        : null,
      status: registration.status,
      savedSteps: registration.savedSteps,
    });
  } catch (error) {
    console.error("PIBO registration read failed:", error);
    return NextResponse.json(
      { error: "We could not load this registration. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to save this registration." }, { status: 401 });
  }
  if (!hasPermission(session.permissions, "clients.manage")) {
    return NextResponse.json({ error: "You do not have permission to update client registrations." }, { status: 403 });
  }

  const { registrationId } = await params;
  if (invalidRegistrationId(registrationId)) {
    return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
  }

  const parsed = updateRegistrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the registration details and try again." },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const registration = await PiboRegistration.findOne({
      _id: registrationId,
      ...clientVisibilityFilter(session.role, session.sub),
    });
    if (!registration) {
      return NextResponse.json({ error: "This registration could not be found." }, { status: 404 });
    }

    const savedSteps = { ...registration.savedSteps };
    if (parsed.data.section === "basic") {
      const wasteModule = registration.wasteModule ?? "plastic-waste";
      const currentCompanyKey = normalizeCompanyName(registration.basicInfo.legalName);
      const nextCompanyKey = normalizeCompanyName(parsed.data.data.legalName);
      const otherCompanies = await PiboRegistration.find({
        _id: { $ne: registration._id },
        ...clientVisibilityFilter(session.role, session.sub),
        $or: [
          { wasteModule },
          { wasteModule: { $exists: false } },
          { wasteModule: null },
        ],
      }).select("companyKey basicInfo.legalName").lean();
      const duplicate = otherCompanies.some((company) =>
        company.companyKey === nextCompanyKey
        || normalizeCompanyName(company.basicInfo.legalName) === nextCompanyKey,
      );
      if (duplicate && nextCompanyKey !== currentCompanyKey) {
        return NextResponse.json(
          { error: "A client with this company legal name already exists in Plastic Waste." },
          { status: 409 },
        );
      }

      registration.set("basicInfo", parsed.data.data);
      // Preserve editable legacy duplicates, but only add the unique key when this record is unambiguous.
      if (!duplicate) registration.set("companyKey", nextCompanyKey);
      savedSteps.basic = true;
    } else if (parsed.data.section === "address") {
      const address = parsed.data.data;
      registration.set("address", {
        ...address,
        communication: address.sameAsRegistered ? address.registered : address.communication,
      });
      savedSteps.address = true;
    } else if (parsed.data.section === "documents") {
      const fileReferences = [
        ...parsed.data.data.certificates
          .filter((certificate) => certificate.fileId)
          .map((certificate) => ({ fileId: certificate.fileId, documentKey: certificate.type })),
        ...parsed.data.data.msmeDetails
          .filter((row) => row.fileId)
          .map((row) => ({ fileId: row.fileId, documentKey: `msme-${row.id}` })),
      ];
      const referencedIds = [...new Set(fileReferences.map((reference) => reference.fileId))];
      const files = referencedIds.length
        ? await PiboRegistrationFile.find({
            _id: { $in: referencedIds },
            registrationId: registration._id,
            ...clientVisibilityFilter(session.role, session.sub),
          }).select("_id documentKey").lean()
        : [];
      const ownedFiles = new Map(files.map((file) => [String(file._id), file.documentKey]));
      if (fileReferences.some((reference) => ownedFiles.get(reference.fileId) !== reference.documentKey)) {
        return NextResponse.json(
          { error: "One of the uploaded files is no longer available. Please upload it again." },
          { status: 400 },
        );
      }

      registration.set("documents", parsed.data.data);
      savedSteps.documents = true;
      registration.set("savedSteps", savedSteps);
      await registration.save();

      await PiboRegistrationFile.deleteMany({
        registrationId: registration._id,
        ...clientVisibilityFilter(session.role, session.sub),
        _id: { $nin: getReferencedFileIds(registration.documents, registration.consents) },
      });

      return NextResponse.json({ ok: true, savedSteps: registration.savedSteps });
    } else {
      const fileReferences = [
        ...parsed.data.data.cteDetails
          .filter((row) => row.fileId)
          .map((row) => ({ fileId: row.fileId, documentKey: `cte-${row.id}` })),
        ...parsed.data.data.ctoDetails
          .filter((row) => row.fileId)
          .map((row) => ({ fileId: row.fileId, documentKey: `cto-${row.id}` })),
      ];
      const referencedIds = [...new Set(fileReferences.map((reference) => reference.fileId))];
      const files = referencedIds.length
        ? await PiboRegistrationFile.find({
            _id: { $in: referencedIds },
            registrationId: registration._id,
            ...clientVisibilityFilter(session.role, session.sub),
          }).select("_id documentKey").lean()
        : [];
      const ownedFiles = new Map(files.map((file) => [String(file._id), file.documentKey]));
      if (fileReferences.some((reference) => ownedFiles.get(reference.fileId) !== reference.documentKey)) {
        return NextResponse.json(
          { error: "One of the uploaded files is no longer available. Please upload it again." },
          { status: 400 },
        );
      }

      const savedSteps = { ...registration.savedSteps };
      registration.set("consents", parsed.data.data);
      savedSteps.consents = true;
      registration.set("savedSteps", savedSteps);

      if (parsed.data.submitClient) {
        if (!savedSteps.basic || !savedSteps.address || !savedSteps.documents) {
          return NextResponse.json(
            { error: "Save Client Basic Info, Company Address, and Company Documents before submitting." },
            { status: 409 },
          );
        }
        registration.set("status", "submitted");
        registration.set("submittedAt", new Date());
      }

      await registration.save();
      await PiboRegistrationFile.deleteMany({
        registrationId: registration._id,
        ...clientVisibilityFilter(session.role, session.sub),
        _id: { $nin: getReferencedFileIds(registration.documents, registration.consents) },
      });
      return NextResponse.json({
        ok: true,
        status: registration.status,
        savedSteps: registration.savedSteps,
      });
    }

    registration.set("savedSteps", savedSteps);
    await registration.save();
    return NextResponse.json({ ok: true, savedSteps: registration.savedSteps });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        { error: "A client with this company legal name already exists in Plastic Waste." },
        { status: 409 },
      );
    }
    console.error("PIBO registration update failed:", error);
    return NextResponse.json(
      { error: "We could not save this registration step. Please try again." },
      { status: 500 },
    );
  }
}
