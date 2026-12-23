/** Reads the sent form. Gives up on anything that is not a form, or is larger than any real inquiry. */
const LARGEST_FORM = 64 * 1024; // bytes

export async function readForm(request: Request): Promise<FormData | undefined> {
  let size = 0;
  const limit = new TransformStream<Uint8Array, Uint8Array>({
    transform(part, stream) {
      size += part.byteLength;
      if (size > LARGEST_FORM) stream.error(new Error('Form too large'));
      else stream.enqueue(part);
    },
  });
  const headers = { 'Content-Type': request.headers.get('Content-Type') ?? '' };
  try {
    return await new Response(request.body?.pipeThrough(limit) ?? null, { headers }).formData();
  } catch {
    return undefined;
  }
}
