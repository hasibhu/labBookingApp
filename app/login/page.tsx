import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
      <AuthForm />
    </div>
  );
}
