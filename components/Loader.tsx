"use client";
import { useLinkStatus } from "next/link";

// A hit circle with its approach ring closing in.
export const Loader = ({ label }: { label: string }) => (
  <p className="loading" role="status"><Ring />{label}</p>
);
export const Ring = () => <span className="ring" aria-hidden="true" />;

// Goes inside a <Link>. Shows while that link's page is on its way.
export const LinkPending = () => (useLinkStatus().pending ? <Ring /> : null);
