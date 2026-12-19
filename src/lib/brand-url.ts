export function brandToUrlParam(brand: string): string {
  return encodeURIComponent(brand);
}

export function brandFromUrlParam(param: string): string {
  return decodeURIComponent(param);
}

export function brandPagePath(brand: string): string {
  return `/brands/${brandToUrlParam(brand)}`;
}

export function earphonePagePath(brand: string, id: string): string {
  return `/brands/${brandToUrlParam(brand)}/${id}`;
}

export function brandComparePagePath(brand: string, ids: string[]): string {
  const base = `${brandPagePath(brand)}/compare`;
  if (ids.length === 0) {
    return base;
  }
  return `${base}?ids=${ids.map(encodeURIComponent).join(",")}`;
}

/** 比較ページの遷移元。「戻る」リンクの行き先を決めるために URL に載せる。 */
export type CompareOrigin =
  | { kind: "search"; query: string }
  | { kind: "diagnose" };

export function comparePagePath(ids: string[], origin?: CompareOrigin): string {
  if (ids.length === 0) {
    return "/compare";
  }
  const params = [`ids=${ids.map(encodeURIComponent).join(",")}`];
  if (origin?.kind === "search" && origin.query.trim()) {
    params.push("from=search", `q=${encodeURIComponent(origin.query.trim())}`);
  } else if (origin?.kind === "diagnose") {
    params.push("from=diagnose");
  }
  return `/compare?${params.join("&")}`;
}
