import { PublicNavbar } from "@/components/public-navbar";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="flex-1 p-6">
        <div>Hello</div>
      </main>
    </div>
  );
}
