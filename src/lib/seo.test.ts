import { describe, expect, it } from "vitest"
import { SITE_URL, pageJsonLd } from "./seo"

describe("pageJsonLd", () => {
  const graph = pageJsonLd({ path: "/pricing", name: "Pricing", description: "Plans and rates.", extra: { mainEntity: { "@type": "OfferCatalog" } } })["@graph"] as Record<string, unknown>[]

  it("describes the page and links it to the site and organisation by @id", () => {
    const page = graph[0]
    expect(page["@type"]).toBe("WebPage")
    expect(page.url).toBe(`${SITE_URL}/pricing`)
    expect(page.isPartOf).toEqual({ "@id": `${SITE_URL}/#website` })
    expect(page.publisher).toEqual({ "@id": `${SITE_URL}/#organization` })
    expect(page.mainEntity).toEqual({ "@type": "OfferCatalog" })
  })

  it("adds a two-step breadcrumb that the page points to", () => {
    const crumbs = graph[1]
    expect(crumbs["@id"]).toBe(`${SITE_URL}/pricing#breadcrumb`)
    expect((graph[0].breadcrumb as { "@id": string })["@id"]).toBe(crumbs["@id"])
    expect((crumbs.itemListElement as { position: number }[]).map((i) => i.position)).toEqual([1, 2])
  })

  it("uses the kind it is given", () => {
    const about = pageJsonLd({ path: "/about", name: "About", description: "x", kind: "AboutPage" })["@graph"] as Record<string, unknown>[]
    expect(about[0]["@type"]).toBe("AboutPage")
  })
})
