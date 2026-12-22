import { redirect } from "next/navigation";
import { getSessionUser, homePath } from "@/lib/auth";

export default async function Home() {
  const user = await getSessionUser();
  redirect(user ? homePath(user) : "/login");
}
