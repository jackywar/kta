export type Responsable = {
  id: string;
  email: string;
  role: "responsable";
  first_name: string | null;
  last_name: string | null;
  telephone: string | null;
  date_naissance: string | null;
  photo_path: string | null;
  disabled_at: string | null;
};

export type ResponsableTileFrat = {
  id: string;
  name: string;
  color_oklch: string;
};

export type ResponsableTileData = Pick<
  Responsable,
  "id" | "email" | "first_name" | "last_name" | "telephone" | "photo_path"
> & {
  frats: ResponsableTileFrat[];
};

export const RESPONSABLE_SELECT =
  "id, email, role, first_name, last_name, telephone, date_naissance, photo_path, disabled_at";

export const RESPONSABLE_TILE_SELECT =
  "id, email, first_name, last_name, telephone, photo_path";

export function responsableDisplayName(responsable: {
  first_name: string | null;
  last_name: string | null;
  email: string;
}): string {
  const fullName = [responsable.first_name, responsable.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  return fullName.length > 0 ? fullName : responsable.email;
}
