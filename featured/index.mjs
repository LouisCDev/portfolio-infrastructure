// Chooses the project featured at the top of the homepage. Runs on the first of each month.
export const slugsFrom = (html) => [...new Set([...html.matchAll(/href="([a-z0-9-]+)" class="pcard-case"/g)].map((m) => m[1]))];

export const monthOf = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).format(date);

/** Next in site order. A second run in the same month keeps the choice, unless one is forced. */
export function pick(slugs, previous, month, { forced, first } = {}) {
  if (!slugs.length) throw new Error('No projects found on the site');
  if (forced) {
    if (!slugs.includes(forced)) throw new Error(`Unknown project: ${forced}`);
    return forced;
  }
  const at = slugs.indexOf(previous?.slug);
  if (at >= 0) return previous.month === month ? previous.slug : slugs[(at + 1) % slugs.length];
  return slugs.includes(first) ? first : slugs[0];
}

export async function handler(event = {}) {
  // The SDK ships with the Lambda runtime; importing it here lets the tests run without it
  const { GetObjectCommand, PutObjectCommand, S3Client } = await import('@aws-sdk/client-s3');
  const s3 = new S3Client({});
  const { BUCKET, SITE_URL, FIRST } = process.env;
  const Key = 'featured-data/featured.json';

  const response = await fetch(`${SITE_URL}/all-projects`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Project list returned HTTP ${response.status}`);
  const slugs = slugsFrom(await response.text());

  let previous;
  try {
    const object = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key }));
    previous = JSON.parse(await object.Body.transformToString());
  } catch (error) {
    // Without ListBucket permission a missing object is reported as AccessDenied
    if (!['NoSuchKey', 'AccessDenied'].includes(error.name)) throw error;
  }

  const month = monthOf(new Date());
  const slug = pick(slugs, previous, month, { forced: event.slug, first: FIRST });
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key,
    Body: JSON.stringify({ slug, month }),
    ContentType: 'application/json',
    CacheControl: 'max-age=300',
  }));
  console.log(JSON.stringify({ slug, month, previous: previous?.slug ?? null, projects: slugs.length }));
  return { slug, month };
}
