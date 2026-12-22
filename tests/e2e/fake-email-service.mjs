/**
 * Loaded before the server in tests. It answers requests to the email service itself, so no email leaves
 * the computer, and shows what would have been sent at http://localhost:OUTBOX_PORT.
 */
import http from 'node:http';

const outbox = [];
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  if (String(input) !== 'https://api.resend.com/emails') return realFetch(input, init);
  outbox.push({ authorization: init.headers.Authorization, ...JSON.parse(init.body) });
  return Response.json({ id: `test-${outbox.length}` });
};

http
  .createServer((_request, response) => {
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify(outbox));
  })
  .listen(Number(process.env.OUTBOX_PORT), 'localhost');
