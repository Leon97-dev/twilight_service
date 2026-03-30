'use client';

import NextLink from 'next/link';
import {
  useParams as useNextParams,
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from 'next/navigation';
import { useCallback } from 'react';
import type { ComponentProps, ReactNode } from 'react';

type SearchParamValue = string | number | boolean | null | undefined;
type SearchParamInput =
  | string
  | URLSearchParams
  | Record<string, SearchParamValue>;

interface LinkProps extends Omit<ComponentProps<typeof NextLink>, 'href'> {
  to: string;
  children: ReactNode;
}

export function Link({ to, children, ...props }: LinkProps) {
  return (
    <NextLink href={to} {...props}>
      {children}
    </NextLink>
  );
}

export function useNavigate() {
  const router = useRouter();

  return useCallback((to: string) => {
    router.push(to);
  }, [router]);
}

export function useParams<
  T extends Record<string, string | string[] | undefined> = Record<
    string,
    string | string[] | undefined
  >,
>() {
  return useNextParams() as T;
}

export function useSearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useNextSearchParams();

  const setSearchParams = (nextParams: SearchParamInput) => {
    const params =
      typeof nextParams === 'string'
        ? new URLSearchParams(nextParams)
        : nextParams instanceof URLSearchParams
        ? new URLSearchParams(nextParams.toString())
        : new URLSearchParams(
            Object.entries(nextParams).flatMap(([key, value]) =>
              value == null ? [] : [[key, String(value)]]
            )
          );

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return [new URLSearchParams(searchParams.toString()), setSearchParams] as const;
}
