import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { companyQuery } from '@/entities/application';
import { authMemory, sessionQuery } from '@/entities/session';
import { supplierQuery } from '@/entities/supplier';
import type { Family } from '@/shared/config';

const contacts = z.object({
  name: z.string(),
  phones: z.array(z.string()).min(1),
  email: z.string(),
  socials: z.array(z.string()),
});

export type SettingsValues = z.infer<typeof contacts>;

const savedContacts = z.object({ issuedAt: z.string(), login: z.string(), values: contacts });

function readContacts(family: Family) {
  try {
    return savedContacts.safeParse(JSON.parse(authMemory.contacts(family) ?? 'null')).data;
  } catch {
    return undefined;
  }
}

// A-089. Контактный номер не меняет сессию входа. Для каждой роли свой набор контактов.
export function useSettings(family: Family) {
  const { i18n } = useTranslation();
  const { data: session } = useQuery({ ...sessionQuery, refetchOnWindowFocus: 'always' });
  // Гард кабинета загружает сессию до открытия формы. При смене аккаунта в другой
  // вкладке сбрасываем и черновик, и кэш компании. Старую ?persona не выбираем заново.
  const [openedFor] = useState(session);
  const changed = session && openedFor && (openedFor.issued_at !== session.issued_at || openedFor.phone !== session.phone);
  useEffect(() => {
    if (!changed) return;
    authMemory.clearContacts();
    window.location.replace(window.location.pathname);
  }, [changed]);
  const { data: company } = useQuery({ ...companyQuery, enabled: family === 'client', throwOnError: true });
  const { data: supplier } = useQuery({ ...supplierQuery, enabled: family === 'supplier', throwOnError: true });
  const [saved, setSaved] = useState(() => readContacts(family));
  const businessName = family === 'client'
    ? (i18n.language === 'ar' ? company?.name_ar : undefined) ?? company?.name
    : supplier?.name;
  if (changed || !session || businessName === undefined) return null;

  const profile = family === 'supplier' ? supplier : undefined;
  const initial = saved?.issuedAt === session.issued_at && saved.login === session.phone
    ? saved.values
    : { name: '', phones: profile?.phones.length ? profile.phones : [session.phone], email: profile?.email ?? '', socials: [] };

  const save = (values: SettingsValues) => {
    const next = { issuedAt: session.issued_at, login: session.phone, values };
    authMemory.setContacts(family, JSON.stringify(next));
    setSaved(next);
  };

  return { initial, businessName, save };
}
