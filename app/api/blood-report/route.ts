import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";
import { parseBloodReport } from "@/lib/claude";

const UPLOAD_DIR = join(process.cwd(), "uploads");

const ALLOWED_TYPES: Record<string, "image/jpeg" | "image/png" | "image/webp" | "application/pdf"> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "application/pdf": "application/pdf",
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const childId = (formData.get("childId") as string) ?? (await getDefaultChildId());

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const mediaType = ALLOWED_TYPES[file.type];
    if (!mediaType) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}. Use JPEG, PNG, WebP, or PDF.` },
        { status: 400 },
      );
    }

    await mkdir(UPLOAD_DIR, { recursive: true });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");

    const timestamp = Date.now();
    const ext = file.name.split(".").pop() || "bin";
    const savedName = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}.${ext}`;
    const filePath = join(UPLOAD_DIR, savedName);
    await writeFile(filePath, buffer);

    const { parsed, rawOutput } = await parseBloodReport(base64, mediaType);

    const report = await prisma.bloodReport.create({
      data: {
        childId,
        fileName: file.name,
        filePath: savedName,
        labJson: JSON.stringify(parsed),
        rawAiOutput: rawOutput,
        reportDate: parsed.reportDate ? new Date(parsed.reportDate) : null,
      },
    });

    return NextResponse.json({ report, parsed });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const childId = searchParams.get("childId") ?? (await getDefaultChildId());

    const reports = await prisma.bloodReport.findMany({
      where: { childId },
      orderBy: { uploadedAt: "desc" },
      take: 20,
    });

    const parsed = reports.map((r) => ({
      ...r,
      labData: JSON.parse(r.labJson),
    }));

    return NextResponse.json({ reports: parsed });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
