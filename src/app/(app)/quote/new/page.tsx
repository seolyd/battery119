import Link from "next/link";
import { notFound } from "next/navigation";
import { QuoteForm } from "@/components/QuoteForm";
import { AppBar } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { quoteCategory } from "@/lib/quote";

export const dynamic = "force-dynamic";
export const metadata = { title: "견적 문의" };

export default async function NewQuote({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const cat = quoteCategory(c);
  if (!cat) notFound();
  const session = await requireUser(`/quote/new?c=${encodeURIComponent(cat.key)}`);

  return (
    <>
      <AppBar title="견적 문의" back="/quote" />
      <main className="content">
        <div className="qt-picked">
          <span aria-hidden="true">{cat.emoji}</span>
          <b>{cat.key}</b>
          <Link href="/quote" className="small">
            다른 항목
          </Link>
        </div>
        <p className="lead" style={{ margin: 0 }}>
          내용을 남겨 주시면 아파트 상가 업체에 물어보고 받은 견적을 이 앱으로 알려 드려요. 중개 수수료는 받지 않아요.
        </p>
        <QuoteForm category={cat} hasPhone={!!session.customer.phone} />
        <p className="small muted">
          {session.customer.dong}동 {session.customer.ho}호로 접수돼요.
        </p>
      </main>
    </>
  );
}
