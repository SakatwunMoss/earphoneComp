"use client";

import { useSyncExternalStore } from "react";

type ContactEmailProps = {
  user: string;
  domain: string;
};

const subscribe = () => () => {};

/**
 * HTML には「user [at] domain」だけを出し、ブラウザで表示したあとに
 * mailto リンクへ置き換える（単純なアドレス収集ボット対策）。
 */
export function ContactEmail({ user, domain }: ContactEmailProps) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!isClient) {
    return (
      <span className="font-medium text-gray-900">
        {user} [at] {domain}
      </span>
    );
  }

  const address = `${user}@${domain}`;
  return (
    <a
      href={`mailto:${address}`}
      className="font-medium text-teal-700 underline decoration-teal-700/30 underline-offset-2 transition-colors hover:text-teal-800"
    >
      {address}
    </a>
  );
}
