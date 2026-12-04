export type PlasticWasteEntityIcon =
  | "factory"
  | "recycle"
  | "paper"
  | "metal"
  | "glass"
  | "sanitary";

export type PlasticWasteEntityTone =
  | "sage"
  | "green"
  | "slate"
  | "stone"
  | "teal"
  | "mauve";

export interface PlasticWasteEntity {
  id: "pibo" | "plastic-processor" | "paper" | "metal" | "glass" | "sanitary";
  label: string;
  tag: string;
  description: string;
  icon: PlasticWasteEntityIcon;
  tone: PlasticWasteEntityTone;
  roles: readonly string[];
}

export const PLASTIC_WASTE_ENTITIES = [
  {
    id: "pibo",
    label: "PIBO",
    tag: "Type I, II, III",
    description: "Producer, Importer & Brand Owner",
    icon: "factory",
    tone: "sage",
    roles: ["Producers", "Importers", "Brand Owners", "Extended Producer Responsibility"],
  },
  {
    id: "plastic-processor",
    label: "PWP",
    tag: "Processors",
    description: "Plastic Waste Processor",
    icon: "recycle",
    tone: "green",
    roles: ["Recyclers", "Waste Processors", "Co-processors", "Waste Management Agencies"],
  },
  {
    id: "paper",
    label: "Paper",
    tag: "Paper Waste",
    description: "Paper Waste Management",
    icon: "paper",
    tone: "slate",
    roles: ["Recyclers", "Manufacturers", "Waste Collectors", "Pulp Mills"],
  },
  {
    id: "metal",
    label: "Metal",
    tag: "Metal Waste",
    description: "Metal Waste Management",
    icon: "metal",
    tone: "stone",
    roles: ["Scrap Dealers", "Foundries", "Recyclers", "Smelters"],
  },
  {
    id: "glass",
    label: "Glass",
    tag: "Glass Waste",
    description: "Glass Waste Management",
    icon: "glass",
    tone: "teal",
    roles: ["Cullet Suppliers", "Glass Manufacturers", "Recyclers", "Bottling Plants"],
  },
  {
    id: "sanitary",
    label: "Sanitary Waste",
    tag: "Sanitary Waste",
    description: "Sanitary Waste Management",
    icon: "sanitary",
    tone: "mauve",
    roles: ["Incinerators", "Collection Agencies", "Disposal Facilities", "Treatment Plants"],
  },
] as const satisfies readonly PlasticWasteEntity[];
