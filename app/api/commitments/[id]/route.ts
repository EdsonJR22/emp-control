import { DomainError, getCommitmentDetail, updateCommitmentCategory } from "../../../../db/storage";
import { apiErrorResponse } from "../../../../lib/api-response";
import { authorizeApiRequest } from "../../../../lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await authorizeApiRequest(request);
    if (!auth.ok) return auth.response;
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      throw new DomainError("Envie um objeto JSON com a classe da NE.");
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)
      || !("category" in payload) || Object.keys(payload).some((key) => key !== "category")) {
      throw new DomainError("Informe apenas a classe da NE no campo category.");
    }
    const { id } = await context.params;
    const commitment = await updateCommitmentCategory(id, payload.category, auth.username);
    return Response.json({ commitment }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await authorizeApiRequest(request);
    if (!auth.ok) return auth.response;
    const { id } = await context.params;
    const commitment = await getCommitmentDetail(id);
    if (!commitment) {
      return Response.json({ error: "NE não encontrada." }, { status: 404 });
    }
    return Response.json({ commitment }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
