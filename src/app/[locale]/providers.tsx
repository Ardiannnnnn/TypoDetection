"use client";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { ThemeProvider } from "@/components/Them-Providers";
import { PendingFile } from "@/components/review/PendingFile";
export function Providers({ children, messages, locale }: {
  children: React.ReactNode; messages: AbstractIntlMessages; locale: string;
}) {
  return <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
    <NextIntlClientProvider messages={messages} locale={locale}><PendingFile>{children}</PendingFile></NextIntlClientProvider>
  </ThemeProvider>;
}
