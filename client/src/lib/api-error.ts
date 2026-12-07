// Errors from apiRequest look like `403: {"message":"..."}`; return just the message.
export function apiErrorMessage(error: Error) {
  const body = error.message.replace(/^\d+:\s*/, '');
  try {
    return JSON.parse(body).message ?? error.message;
  } catch {
    return body;
  }
}
