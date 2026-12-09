import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: send visitors without an admin cookie to the login page.
// Every admin page and API still verifies the session on the server.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("uca_admin")) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/admin/:path+",
};
