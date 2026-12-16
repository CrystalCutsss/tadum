// /c/help, /s/help — контактные данные текущего кабинета.
import { RiAddLine, RiLockLine } from '@remixicon/react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { emailError } from '@/entities/supplier';
import type { Family } from '@/shared/config';
import { Button, Field, FieldError, FieldLabel, Icon, Input, RiCheckboxCircleFill, RiDeleteBinLine, Skeleton, toast } from '@/shared/ui';

import { useSettings, type SettingsValues } from './use-settings';

const lockedInputClass = 'h-11 rounded-lg bg-muted disabled:cursor-default disabled:opacity-100';

export function HelpScreen({ family }: { family: Family }) {
  const settings = useSettings(family);
  return settings ? <SettingsForm key={family} {...settings} /> : <Skeleton className="h-96 max-w-2xl" aria-busy="true" />;
}

function normalized({ name, phones, email, socials }: SettingsValues): SettingsValues {
  return {
    name: name.trim(),
    phones: phones.map((v, i) => i === 0 ? v : v.trim()).filter((v, i) => i === 0 || v !== ''),
    email: email.trim(),
    socials: socials.map((v) => v.trim()).filter(Boolean),
  };
}

function invalidAdditionalPhone(value: string, index: number) {
  return index > 0 && value.trim() !== '' && !/^\+?\p{Nd}{7,15}$/u.test(value.replace(/[\s()-]/g, ''));
}

interface SettingsProps {
  initial: SettingsValues;
  businessName: string;
  save: (values: SettingsValues) => void;
}

export function SettingsForm({ initial, businessName, save }: SettingsProps) {
  const { t } = useTranslation();
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const [tried, setTried] = useState(false);
  const values = normalized(draft);
  // Пустая дополнительная строка сама по себе не меняет профиль.
  const dirty = JSON.stringify(values) !== JSON.stringify(normalized(initial));
  const invalidEmail = emailError(values.email) === 'invalid';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty) return;
    const invalidPhone = draft.phones.findIndex(invalidAdditionalPhone);
    if (invalidPhone !== -1 || invalidEmail) {
      setTried(true);
      const target = invalidPhone !== -1 ? 'phones-' + invalidPhone : 'email';
      const input = event.currentTarget.elements.namedItem(target);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }
    save(values);
    setDraft(values);
    setTried(false);
    toast.success(t('settings.saved'), { icon: <Icon icon={RiCheckboxCircleFill} className="size-4 text-status-done" /> });
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <h1 className="text-2xl font-semibold">{t('help.title')}</h1>
      <form noValidate onSubmit={submit} className="@container flex flex-col gap-5">
        <div className="grid gap-x-6 gap-y-5 @lg:grid-cols-2">
          <Field className="gap-2">
            <FieldLabel htmlFor={id + '-name'}>{t('settings.name')}</FieldLabel>
            <Input
              id={id + '-name'}
              dir="auto"
              autoComplete="name"
              className="h-11 cursor-pointer rounded-lg focus:cursor-text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </Field>
          <Field className="gap-2">
            <FieldLabel htmlFor={id + '-business'}>
              {t('settings.businessName')}
              <Icon icon={RiLockLine} className="size-4 text-muted-foreground" />
            </FieldLabel>
            <Input id={id + '-business'} disabled dir="auto" className={lockedInputClass} value={businessName} />
          </Field>
        </div>
        <ContactFields kind="phones" values={draft.phones} onChange={(phones) => setDraft({ ...draft, phones })} tried={tried} />
        <Field className="gap-2">
          <FieldLabel htmlFor={id + '-email'}>{t('settings.email')}</FieldLabel>
          <Input
            id={id + '-email'}
            name="email"
            type="email"
            autoComplete="email"
            dir="ltr"
            className="h-11 cursor-pointer rounded-lg focus:cursor-text"
            value={draft.email}
            aria-invalid={tried && invalidEmail}
            aria-describedby={tried && invalidEmail ? id + '-email-error' : undefined}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          />
          {tried && invalidEmail && <FieldError id={id + '-email-error'}>{t('settings.invalidEmail')}</FieldError>}
        </Field>
        <ContactFields kind="socials" values={draft.socials} onChange={(socials) => setDraft({ ...draft, socials })} tried={tried} />
        {dirty && (
          <Button type="submit" size="lg" className="min-h-11 sm:self-start">
            {t('settings.save')}
          </Button>
        )}
      </form>
    </div>
  );
}

interface ContactFieldsProps {
  kind: 'phones' | 'socials';
  values: string[];
  onChange: (values: string[]) => void;
  tried: boolean;
}

function ContactFields({ kind, values, onChange, tried }: ContactFieldsProps) {
  const { t } = useTranslation();
  const prefix = useId();
  const phone = kind === 'phones';
  const label = phone ? t('settings.phone') : t('settings.social');
  const remove = phone ? t('settings.removePhone') : t('settings.removeSocial');
  const rows = values.length ? values : [''];
  const focusNew = useRef(false);
  const addButton = useRef<HTMLButtonElement>(null);

  return (
    <Field className="gap-2">
      <FieldLabel htmlFor={prefix + '-0'}>
        {label}
        {phone && <Icon icon={RiLockLine} className="size-4 text-muted-foreground" />}
      </FieldLabel>
      {rows.map((value, i) => {
        const id = prefix + '-' + i;
        const locked = phone && i === 0;
        const invalid = tried && phone && invalidAdditionalPhone(value, i);
        return (
          <div key={id} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Input
                id={id}
                name={kind + '-' + i}
                ref={(el) => {
                  if (el && focusNew.current && i === rows.length - 1) {
                    focusNew.current = false;
                    el.focus();
                  }
                }}
                aria-label={i === 0 ? undefined : label + ' ' + (i + 1)}
                type={phone ? 'tel' : 'text'}
                autoComplete="off"
                disabled={locked}
                dir="ltr"
                className={locked ? lockedInputClass : 'h-11 cursor-pointer rounded-lg focus:cursor-text'}
                value={value}
                aria-invalid={invalid}
                aria-describedby={invalid ? id + '-error' : undefined}
                onChange={locked ? undefined : (e) => onChange(rows.map((v, j) => (j === i ? e.target.value : v)))}
              />
              {i > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className="size-11 text-muted-foreground hover:text-destructive"
                  aria-label={remove + ' ' + (i + 1)}
                  onClick={() => {
                    if (phone && i === 1) addButton.current?.focus();
                    else document.getElementById(prefix + '-' + (i - 1))?.focus();
                    onChange(rows.filter((_, j) => j !== i));
                  }}
                >
                  <Icon icon={RiDeleteBinLine} className="size-5" />
                </Button>
              )}
            </div>
            {invalid && <FieldError id={id + '-error'}>{t('settings.invalidPhone')}</FieldError>}
          </div>
        );
      })}
      <div className="flex justify-start">
        <Button
          ref={addButton}
          type="button"
          variant="ghost"
          size="sm"
          className="relative text-primary after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 dark:text-foreground"
          onClick={() => {
            focusNew.current = true;
            onChange([...rows, '']);
          }}
        >
          <Icon icon={RiAddLine} className="size-4" />
          {phone ? t('settings.addPhone') : t('settings.addSocial')}
        </Button>
      </div>
    </Field>
  );
}
