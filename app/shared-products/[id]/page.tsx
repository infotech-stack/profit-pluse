// app/products/[id]/page.tsx - NOW SIMPLIFIED!
'use client';

import ProductView from '@/app/components/shared-productsView';
import { useParams, useSearchParams } from 'next/navigation';


export default function CustomerProductPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  
  const productId = params.id as string;
  const referralId = searchParams.get('ref');

  return (
    <ProductView 
      productId={productId}
      mode="page"
      referralId={referralId}
    />
  );
}