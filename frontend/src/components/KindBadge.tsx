import { useTaxonomy } from "../api/queries";

/**
 * A project's type, coloured by the kind of project the matcher treats it as
 * (hackathon red, research blue, startup yellow, open source teal).
 */
export function KindBadge({ type }: { type: string }) {
  const { data: taxonomy } = useTaxonomy();
  const option = taxonomy?.projectTypes.find((t) => t.value === type);
  const kind = option?.mlCategory ?? "hackathon";
  return <span className={`badge badge-kind badge-kind--${kind}`}>{option?.label ?? type}</span>;
}
