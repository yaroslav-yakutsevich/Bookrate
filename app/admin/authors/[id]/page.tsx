import { requireAdminPage } from "@/lib/admin-guard";
import { notFound } from "next/navigation";
import { AuthorForm } from "@/components/author-form";
import { ApiError } from "@/lib/errors";
import { getAuthor } from "@/lib/services/authors";

export default async function AdminEditAuthorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const author = await getAuthor(id).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
  if (!author) notFound();

  return (
    <div>
      <h2 className="mb-6 text-2xl font-semibold">Редактирование: {author.name}</h2>
      <AuthorForm author={author} />
    </div>
  );
}
