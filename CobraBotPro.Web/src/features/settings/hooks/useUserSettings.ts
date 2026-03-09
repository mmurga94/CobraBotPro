import { useAtom } from 'jotai'
import { useMutation } from '@tanstack/react-query'
import { settingsApi } from '../api/settingsApi'
import { localCurrencyAtom } from '../atoms/settingsAtom'

export function useUpdateLocalCurrency() {
  const [, setLocalCurrency] = useAtom(localCurrencyAtom)

  return useMutation({
    mutationFn: (currency: string) =>
      settingsApi.updateSettings({ localCurrency: currency }),
    onSuccess: (_, currency) => {
      setLocalCurrency(currency)
    },
  })
}
