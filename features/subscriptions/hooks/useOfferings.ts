import { useEffect, useState } from 'react';
import Purchases, { PurchasesPackage } from 'react-native-purchases';

interface Offerings {
  packages: PurchasesPackage[];
  loading: boolean;
  error: string | null;
}

export function useOfferings(): Offerings {
  const [state, setState] = useState<Offerings>({
    packages: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    Purchases.getOfferings()
      .then((offerings) => {
        const packages = offerings.current?.availablePackages ?? [];
        console.log(packages);
        setState({ packages, loading: false, error: null });
      })
      .catch((err) => {
        setState((prev) => ({ ...prev, loading: false, error: err.message }));
      });
  }, []);

  return state;
}
