"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "../components/ui";
import { ERROR_PAGE_BUTTON_TEXT, ERROR_PAGE_TITLE } from "../constants";

const ErrorPage = () => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5">
    <CircleAlert aria-hidden className="size-14 text-destructive" />
    <h1 className="text-xl font-extrabold">{ERROR_PAGE_TITLE}</h1>
    <Button asChild>
      <Link href="/">{ERROR_PAGE_BUTTON_TEXT}</Link>
    </Button>
  </div>
);

export default ErrorPage;
