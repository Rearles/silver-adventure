/**
 * Reads the NPC that the NPC creator stores inside its PDFs: in the file's properties, or
 * in a hidden note on the first page of a filled-in character sheet. Null when there is none.
 * The file is only read in this browser and is not uploaded.
 */
export async function readCharacterPdf(file: Blob): Promise<unknown> {
  // Only the GM needs the PDF reader, so it loads on first use. Loading the second file
  // makes the reader work inside the page, without starting a separate script.
  const [{ getDocument }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    // @ts-expect-error the package has no types for this file
    import('pdfjs-dist/legacy/build/pdf.worker.mjs'),
  ]);
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    const { info } = await pdf.getMetadata();
    let found = (info as { Custom?: Map<string, unknown> }).Custom?.get('AetherNPC');
    if (typeof found !== 'string') {
      const notes = await (await pdf.getPage(1)).getAnnotations({ intent: 'any' });
      const texts = notes.map((note) => String(note.contentsObj?.str ?? ''));
      found = texts.find((text) => text.startsWith('AetherNPC:'))?.slice('AetherNPC:'.length);
    }
    return typeof found === 'string' ? JSON.parse(found) : null;
  } catch {
    return null;
  } finally {
    await task.destroy();
  }
}
