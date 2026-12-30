import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { Sunrise } from "@/components/ui/sunrise";

export const metadata: Metadata = {
  title: "Log in | Telegram AI Assistant",
};

export default function LoginPage() {
  return (
    <main className="horizon flex min-h-dvh flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-sm">
        <Sunrise className="w-48" />
        <h1 className="mt-6 text-center text-3xl font-semibold tracking-tight">
          Welcome back
        </h1>
        <p className="mt-2 text-center text-muted">
          Log in to use your Telegram AI Assistant.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
