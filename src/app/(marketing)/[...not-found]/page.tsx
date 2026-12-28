import { notFound } from "next/navigation";

// Any URL that no real route claims lands here, so the 404 renders inside the
// (marketing) layout's branded shell instead of the root not-found boundary.
export default function CatchAllNotFound() {
  notFound();
}
