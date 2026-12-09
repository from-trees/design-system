import { useState } from "react";
import {
  Button,
  Dialog,
  ParameterRow,
  SearchableObjectSelector,
  type SearchableObjectOption,
} from "@from-trees/ui";

const fixtures: readonly SearchableObjectOption[] = [
  {
    id: "bridge",
    label: "Harbor Bridge",
    secondaryLabel: "Brushed brass",
    metadata: "Kitchen faucet",
    searchValues: [
      "Harbor Plumbing",
      "HB-104-BB",
      "bridge mount",
      "two handles",
    ],
  },
  {
    id: "arc",
    label: "Field Arc",
    secondaryLabel: "Polished chrome",
    metadata: "Bathroom faucet",
    searchValues: ["Field Fixtures", "FA-230-PC", "single hole"],
  },
  {
    id: "wall",
    label: "Field Wall",
    secondaryLabel: "Brushed brass",
    metadata: "Kitchen faucet",
    searchValues: ["Field Fixtures", "FW-451-BB", "wall mount"],
    disabled: true,
  },
  ...Array.from({ length: 1000 }, (_, i) => ({
    id: `fixture-${i + 1}`,
    label: `Series ${i + 1} Pull-down`,
    secondaryLabel: i % 2 === 0 ? "Matte black" : "Brushed nickel",
    metadata: "Kitchen faucet",
    searchValues: [`SP-${1001 + i}`, "single hole"],
  })),
];

const specialFixtures = [
  { id: "built-in", label: "Built-in" },
  { id: "none", label: "None" },
];

const materials: readonly SearchableObjectOption[] = [
  {
    id: "oak",
    label: "White oak",
    secondaryLabel: "Natural finish",
    metadata: "Veneer",
    thumbnail: "./swatches/oak.jpg",
    searchValues: ["WO-118", "quartersawn"],
  },
  {
    id: "walnut",
    label: "American walnut",
    secondaryLabel: "Clear satin",
    metadata: "Veneer",
    thumbnail: "./swatches/walnut.jpg",
    searchValues: ["WA-242", "dark timber"],
  },
  {
    id: "granite",
    label: "Honed granite",
    metadata: "Countertop",
    thumbnail: "./swatches/granite.jpg",
    searchValues: ["GR-315", "stone"],
  },
];
const specialMaterials = [{ id: "default", label: "Default" }];

export function SearchableObjectSelectorDemo() {
  const [fixture, setFixture] = useState("built-in");
  const [material, setMaterial] = useState("oak");
  const [customizing, setCustomizing] = useState(false);
  return (
    <>
      <ParameterRow label="Material">
        <SearchableObjectSelector
          label="Material"
          options={materials}
          specialOptions={specialMaterials}
          value={material}
          onChange={setMaterial}
        />
      </ParameterRow>
      <Button onPress={() => setCustomizing(true)}>Customize cabinet</Button>
      <Dialog
        title="Customize cabinet"
        open={customizing}
        onOpenChange={setCustomizing}
      >
        <ParameterRow
          label="Faucet"
          help="Choose a fixture by name, finish, SKU or tag."
        >
          <SearchableObjectSelector
            label="Faucet"
            options={fixtures}
            specialOptions={specialFixtures}
            value={fixture}
            onChange={setFixture}
          />
        </ParameterRow>
      </Dialog>
    </>
  );
}
