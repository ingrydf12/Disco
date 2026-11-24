import { apiFetch } from "./api";

export async function renameThread(threadId: number, title: string) {
  const res = await apiFetch(`/history/${threadId}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
  return res.json();
}

export async function deleteThread(threadId: number): Promise<void> {
  await apiFetch(`/history/${threadId}`, {
    method: "DELETE",
  });
}
