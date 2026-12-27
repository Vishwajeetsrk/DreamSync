import { NextResponse, NextRequest } from 'next/server';
import { callAI, parseJSON } from '@/lib/ai';
import { verifyPdfMagicBytes, verifyDocxMagicBytes, verifyDocMagicBytes } from '@/lib/security';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse/lib/pdf-parse.js');
    const data = await pdfParse(buffer);
    return (data.text as string) || '';
  } catch (e: unknown) {
    throw new Error(`PDF parsing failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  } catch (e: unknown) {
    throw new Error(`Word parsing failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}

const PARSE_SYSTEM_PROMPT = `You are an expert Resume Parser. 
Extract structured data from the provided resume text and map it into the following JSON schema. 
Be extremely accurate. If a section is missing, provide an empty array/string/null.

SCHEMA:
{
  "personalInfo": {
    "fullName": "string",
    "role": "string",
    "email": "string",
    "phone": "string",
    "location": "string",
    "linkedin": "string",
    "github": "string"
  },
  "summary": "string",
  "skills": [
    { "category": "string", "items": "string" }
  ],
  "experience": [
    { "company": "string", "role": "string", "location": "string", "date": "string", "bullets": ["string"] }
  ],
  "education": [
    { "school": "string", "degree": "string", "location": "string", "date": "string" }
  ],
  "projects": [
    { "name": "string", "link": "string", "description": "string" }
  ],
  "achievements": ["string"],
  "languages": ["string"],
  "certifications": [
    { "name": "string", "issuer": "string", "date": "string", "link": "string" }
  ],
  "extra": "string"
}

RETURN ONLY THE JSON OBJECT.`;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: 'Uploaded file is empty' }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'File too large. Maximum size is 5MB.' }, { status: 413 });
    }

    const lowerName = file.name.toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let resumeText = '';
    if (lowerName.endsWith('.pdf')) {
      if (!verifyPdfMagicBytes(buffer)) {
        return NextResponse.json({ error: 'Invalid PDF file signature.' }, { status: 400 });
      }
      resumeText = await extractPdfText(buffer);
    } else if (lowerName.endsWith('.docx')) {
      if (!verifyDocxMagicBytes(buffer)) {
        return NextResponse.json({ error: 'Invalid DOCX file signature.' }, { status: 400 });
      }
      resumeText = await extractDocxText(buffer);
    } else if (lowerName.endsWith('.doc')) {
      if (!verifyDocMagicBytes(buffer)) {
        return NextResponse.json({ error: 'Invalid DOC file signature.' }, { status: 400 });
      }
      resumeText = await extractDocxText(buffer);
    } else {
      return NextResponse.json({ error: 'Unsupported file format. Upload PDF, DOCX, or DOC.' }, { status: 400 });
    }

    if (!resumeText || resumeText.trim().length < 20) {
      return NextResponse.json(
        { error: 'Could not extract readable text from this file. Please upload a text-based resume.' },
        { status: 422 }
      );
    }

    const { content } = await callAI(
      [
        { role: 'system', content: PARSE_SYSTEM_PROMPT },
        { role: 'user', content: `Extract data from this resume text:\n\n${resumeText.slice(0, 10000)}` },
      ],
      { jsonMode: true, temperature: 0.1 }
    );

    const parsedData = parseJSON<object>(content);
    return NextResponse.json(parsedData);
  } catch (error: unknown) {
    console.error('[resume-parse] Error:', error);
    return NextResponse.json({ error: 'Failed to parse resume content.' }, { status: 500 });
  }
}
