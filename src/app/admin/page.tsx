import { redirect } from "next/navigation";
import { FileText, ShieldCheck } from "lucide-react";
import { ModerationActions } from "@/components/moderation-actions";
import { CsvImportForm } from "@/components/csv-import-form";
import { CatalogManager } from "@/components/catalog-manager";
import { SiteShell } from "@/components/site-shell";
import { getLanguage, getMessages } from "@/lib/i18n";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const language = getLanguage((await searchParams).lang); const t = getMessages(language);
  const userClient = await createSupabaseServerClient();
  const { data: { user } } = userClient ? await userClient.auth.getUser() : { data: { user: null } };
  if (!user) redirect(`/sign-in?next=%2Fadmin&lang=${language}`);
  const admin = createSupabaseAdminClient();
  if (!admin) return <SiteShell language={language}><div className="page-content"><div className="empty-state"><ShieldCheck size={20} /><p>{t.catalogPending}</p></div></div></SiteShell>;
  const { data: role } = await admin.from("user_roles").select("role").eq("user_id", user.id).in("role", ["admin", "moderator"]).maybeSingle();
  if (!role) redirect(`/?lang=${language}`);
  const [{ data: reports }, { data: audit }, { data: catalogPlaces }, { data: catalogCategories }, { data: catalogItems }] = await Promise.all([
    admin.from("price_reports").select("id,place_id,locality_label,category_id,item_id,amount,currency,unit_label,observed_on,conditions,description,receipt_path,created_at,contributor_id").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
    admin.from("audit_logs").select("id,action,target_table,target_id,reason,created_at,actor_id").order("created_at", { ascending: false }).limit(30),
    admin.from("places").select("id,name,slug,place_type,parent_id,is_active").order("name"),
    admin.from("categories").select("id,slug,name_en,name_ta,freshness_days,is_active").order("slug"),
    admin.from("items").select("id,slug,name,category_id,is_active").order("name"),
  ]);
  const placeIds = [...new Set((reports ?? []).map((row) => row.place_id))];
  const categoryIds = [...new Set((reports ?? []).map((row) => row.category_id))];
  const itemIds = [...new Set((reports ?? []).map((row) => row.item_id))];
  const [{ data: places }, { data: categories }, { data: items }] = await Promise.all([
    placeIds.length ? admin.from("places").select("id,name").in("id", placeIds) : Promise.resolve({ data: [] }),
    categoryIds.length ? admin.from("categories").select("id,name_en,name_ta").in("id", categoryIds) : Promise.resolve({ data: [] }),
    itemIds.length ? admin.from("items").select("id,name").in("id", itemIds) : Promise.resolve({ data: [] }),
  ]);
  const placeMap = new Map((places ?? []).map((row) => [row.id, row.name]));
  const categoryMap = new Map((categories ?? []).map((row) => [row.id, language === "ta" ? row.name_ta : row.name_en]));
  const itemMap = new Map((items ?? []).map((row) => [row.id, row.name]));
  const receipts = await Promise.all((reports ?? []).map(async (report) => {
    if (!report.receipt_path) return [report.id, null] as const;
    const { data } = await admin.storage.from("receipts").createSignedUrl(report.receipt_path, 60);
    return [report.id, data?.signedUrl ?? null] as const;
  }));
  const receiptMap = new Map(receipts);
  return <SiteShell language={language}>
    <section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{language === "ta" ? "தனிப்பட்ட மதிப்பாய்வு" : "Restricted moderation workspace"}</p><h1>{t.adminTitle}</h1><p>{language === "ta" ? "புதிய அறிக்கைகள் மதிப்பாய்வாகும் வரை பொதுவில் காட்டப்படாது." : "New reports stay out of public ranges until they are reviewed."}</p></div></section>
    <section className="page-content">
      <h2 className="admin-section-title">{language === "ta" ? "இடங்கள், வகைகள் மற்றும் பொருட்கள்" : "Destinations and catalogue"}</h2>
      <CatalogManager places={catalogPlaces ?? []} categories={catalogCategories ?? []} items={catalogItems ?? []} />
      <h2 className="admin-section-title">{language === "ta" ? "அதிகாரப்பூர்வ கட்டண இறக்குமதி" : "Import official fare data"}</h2>
      <CsvImportForm />
      <h2 className="admin-section-title">{language === "ta" ? "நிலுவையில் உள்ள அறிக்கைகள்" : "Pending reports"} <span>{reports?.length ?? 0}</span></h2>
      {reports?.length ? reports.map((report) => <article className="report-card" key={report.id}>
        <h3>{itemMap.get(report.item_id) ?? "Price report"} · ₹{Number(report.amount).toLocaleString("en-IN")} {report.currency}</h3>
        <p>{placeMap.get(report.place_id) ?? "—"}{report.locality_label ? ` · ${report.locality_label}` : ""} · {categoryMap.get(report.category_id) ?? "—"} · {report.unit_label}</p>
        <p>{language === "ta" ? "பார்த்த தேதி" : "Observed"}: {report.observed_on}{report.description ? ` · ${report.description}` : ""}</p>
        <small className="report-source">{language === "ta" ? "பங்களிப்பாளர்" : "Contributor"}: {report.contributor_id.slice(0, 8)}… · {new Date(report.created_at).toLocaleString(language === "ta" ? "ta-IN" : "en-IN")}</small>
        {receiptMap.get(report.id) && <p><a className="text-link" href={receiptMap.get(report.id)!} target="_blank" rel="noreferrer"><FileText size={15} />{language === "ta" ? "தற்காலிக ரசீதைப் பார்க்க" : "View private receipt (60 sec link)"}</a></p>}
        <ModerationActions reportId={report.id} />
      </article>) : <div className="empty-state"><span className="empty-symbol"><ShieldCheck size={20} /></span><div><h3>{t.pendingEmpty}</h3></div></div>}
      <h2 className="admin-section-title audit-title">{language === "ta" ? "சமீபத்திய தணிக்கை நிகழ்வுகள்" : "Recent audit events"}</h2>
      <div className="audit-list">{audit?.map((event) => <div className="audit-row" key={event.id}><strong>{event.action}</strong><span>{event.target_table} · {event.target_id}</span><time>{new Date(event.created_at).toLocaleString(language === "ta" ? "ta-IN" : "en-IN")}</time>{event.reason && <p>{event.reason}</p>}</div>)}</div>
    </section>
  </SiteShell>;
}
