'use client';

import { useState } from 'react';

import { AccountField } from '@/components/account-form/account-field';

/** O botão de mostrar a senha vale para os dois campos. */
export function NewPasswordFields() {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <>
      <AccountField
        id="password"
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        isPasswordVisible={isPasswordVisible}
        onTogglePassword={() => setIsPasswordVisible(!isPasswordVisible)}
      />
      <AccountField
        id="password-confirmation"
        label="Confirmar nova senha"
        type="password"
        autoComplete="new-password"
        isPasswordVisible={isPasswordVisible}
      />
    </>
  );
}
