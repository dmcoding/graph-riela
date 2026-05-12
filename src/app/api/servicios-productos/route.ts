import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function GET() {
  const filePath = path.join(process.cwd(), 'src/data/servicios-productos.json')
  const file = await readFile(filePath, 'utf8')

  return NextResponse.json(JSON.parse(file))
}
