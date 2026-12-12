import React, { useEffect } from 'react';
import { ProductPacks } from '@/components/ui/product-packs';

export default function Pricing() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return <ProductPacks />;
}
