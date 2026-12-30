import Link from "next/link";

/** The site's own 404 page has a header and footer, which must not go inside the admin layout. */
export default function AdminNotFound() {
  return (
    <div className="band">
      <div className="wrap">
        <div>
          <Link href="/admin">All events</Link>
          <h1>Event not <em>found</em></h1>
        </div>
      </div>
    </div>
  );
}
