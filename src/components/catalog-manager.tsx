"use client";

import { useState } from "react";
import { CircleAlert, LoaderCircle, Plus, Save } from "lucide-react";

type PlaceRow = { id: string; name: string; slug: string; place_type: string; parent_id: string | null; is_active: boolean };
type CategoryRow = { id: string; slug: string; name_en: string; name_ta: string; freshness_days: number; is_active: boolean };
type ItemRow = { id: string; slug: string; name: string; category_id: string; is_active: boolean };

export function CatalogManager({ places, categories, items }: { places: PlaceRow[]; categories: CategoryRow[]; items: ItemRow[] }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function save(payload: Record<string, unknown>, form?: HTMLFormElement) {
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/catalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save.");
      setMessage("Saved. Refresh to see the updated catalogue."); form?.reset();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not save."); }
    finally { setBusy(false); }
  }
  function handle(event: React.FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form));
    void save({ ...values, action, isActive: values.isActive === "true", freshnessDays: values.freshnessDays ? Number(values.freshnessDays) : undefined }, form);
  }
  const statePlaces = places.filter((place) => place.place_type === "state" || place.place_type === "destination" || place.place_type === "locality");
  return <div className="catalog-manager">
    <div className="catalog-manager-grid">
      <form className="form-panel admin-mini-form" onSubmit={(event) => handle(event, "create_place")}>
        <h3><Plus size={16} />Add destination or locality</h3>
        <label>Name<input name="name" required maxLength={120} /></label>
        <label>URL slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} placeholder="coonoor" /></label>
        <label>Place type<select name="placeType" defaultValue="destination"><option value="state">State</option><option value="destination">Destination</option><option value="locality">Locality</option><option value="neighbourhood">Neighbourhood</option></select></label>
        <label>Parent place<select name="parentSlug" defaultValue=""><option value="">No parent (state)</option>{statePlaces.map((place) => <option key={place.id} value={place.slug}>{place.name} · {place.place_type}</option>)}</select></label>
        <label>State name<input name="stateName" maxLength={120} /></label>
        <button className="button-small" disabled={busy}><Save size={14} />Save place</button>
      </form>
      <form className="form-panel admin-mini-form" onSubmit={(event) => handle(event, "create_item")}>
        <h3><Plus size={16} />Add comparison item</h3>
        <label>Category<select name="category">{categories.map((category) => <option key={category.id} value={category.slug}>{category.name_en}</option>)}</select></label>
        <label>Item name (English)<input name="name" required maxLength={140} /></label>
        <label>Item name (Tamil)<input name="nameTa" maxLength={140} /></label>
        <label>Item slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={140} /></label>
        <label>Item type<input name="itemType" required maxLength={40} defaultValue="service" /></label>
        <button className="button-small" disabled={busy}><Save size={14} />Save item</button>
      </form>
    </div>
    <h3 className="catalog-subtitle">Category labels and freshness</h3>
    <div className="category-config-list">{categories.map((category) => <form className="form-panel category-config" key={category.id} onSubmit={(event) => handle(event, "update_category")}>
      <input type="hidden" name="slug" value={category.slug} />
      <label>English<input name="nameEn" defaultValue={category.name_en} required maxLength={80} /></label>
      <label>Tamil<input name="nameTa" defaultValue={category.name_ta} required maxLength={80} /></label>
      <label>Freshness days<input type="number" name="freshnessDays" min="1" max="730" defaultValue={category.freshness_days} required /></label>
      <label>Active<select name="isActive" defaultValue={String(category.is_active)}><option value="true">Active</option><option value="false">Inactive</option></select></label>
      <button className="button-small" disabled={busy}><Save size={14} />Save</button>
    </form>)}</div>
    <h3 className="catalog-subtitle">Places and comparison items</h3>
    <div className="catalog-list">{places.map((place) => <div className="catalog-row" key={place.id}><span><strong>{place.name}</strong><small>{place.slug} · {place.place_type}</small></span><button className="button-small" disabled={busy} onClick={() => void save({ action: "update_place", slug: place.slug, isActive: !place.is_active })}>{place.is_active ? "Deactivate" : "Activate"}</button></div>)}
      {items.map((item) => <div className="catalog-row" key={item.id}><span><strong>{item.name}</strong><small>{item.slug}</small></span><button className="button-small" disabled={busy} onClick={() => void save({ action: "update_item", id: item.id, isActive: !item.is_active })}>{item.is_active ? "Deactivate" : "Activate"}</button></div>)}
    </div>
    {message && <p className="auth-status" role="status">{message}</p>}{error && <p className="form-error"><CircleAlert size={15} />{error}</p>}{busy && <span className="sr-only"><LoaderCircle className="spin" /></span>}
  </div>;
}
