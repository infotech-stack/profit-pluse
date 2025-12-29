// /src/hooks/useProducts.ts
import { useState, useCallback, useEffect } from 'react';
import { Product, ProductFormData, ValidationErrors, FieldState } from '@/src/types/products';
import { useAuth } from '@/src/lib/auth-context';
import { supabase } from '@/src/lib/supabase-client';

// Interface for useProducts hook
interface UseProductsReturn {
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  fetchProducts: () => Promise<void>;
  handleDelete: (productId: string) => Promise<void>;
  updateProduct: (updatedProduct: Product) => void;
  stats: {
    total: number;
    active: number;
    outOfStock: number;
    totalValue: number;
  };
}

// Main useProducts hook for fetching and managing products
export function useProducts(): UseProductsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { session } = useAuth();

  const fetchProducts = useCallback(async () => {
    try {
      setError(null);
      const token = session?.access_token;
      
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('/api/admin/products', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch products: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setProducts(data.products || []);
      } else {
        throw new Error(data.error || 'Failed to fetch products');
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session]);

  const handleDelete = useCallback(async (productId: string) => {
    try {
      const token = session?.access_token;
      
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`/api/admin/products?id=${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete product');
      }

      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err) {
      console.error('Error deleting product:', err);
      throw err;
    }
  }, [session]);

  const updateProduct = useCallback((updatedProduct: Product) => {
    setProducts(prev => prev.map(p => 
      p.id === updatedProduct.id ? updatedProduct : p
    ));
  }, []);

  useEffect(() => {
    if (session) {
      fetchProducts();
    }
  }, [session, fetchProducts]);

  const stats = {
    total: products.length,
    active: products.filter(p => p.product_status === 'active').length,
    outOfStock: products.filter(p => p.stock_quantity === 0).length,
    totalValue: products.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0)
  };

  return {
    products,
    loading,
    error,
    refreshing,
    fetchProducts,
    handleDelete,
    updateProduct,
    stats
  };
}

// Hook for adding/creating new products
export function useAddProduct(mode: 'add' | 'edit' = 'add', productId?: string) {
  const [formData, setFormData] = useState<ProductFormData>({
    product_name: '',
    sku: '',
    description: '',
    price: '',
    compare_price: '',
    cost: '',
    stock_quantity: '',
    low_stock_threshold: '',
    category: '',
    product_status: 'active',
    commission_value: '',
    business_value: '',
    weight_kg: '',
    length_cm: '',
    width_cm: '',
    height_cm: '',
    tags: []
  });

  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [fieldStates, setFieldStates] = useState<Record<string, FieldState>>({});
  const [existingImages, setExistingImages] = useState<Array<{id: string, image_url: string}>>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);

  const categories = [
    'Health & Wellness',
    'Beauty & Skincare',
    'Nutrition',
    'Fitness',
    'Home Goods',
    'Electronics',
    'Fashion'
  ];

  // Function to handle deleting existing images
  const removeExistingImage = useCallback((imageId: string) => {
    setImagesToDelete(prev => [...prev, imageId]);
    setExistingImages(prev => prev.filter(img => img.id !== imageId));
  }, []);

  // Function to restore deleted image
  const restoreExistingImage = useCallback((imageId: string) => {
    setImagesToDelete(prev => prev.filter(id => id !== imageId));
    // You would need to restore the image from original data
  }, []);

  const validateForm = useCallback((): boolean => {
    const newErrors: ValidationErrors = {};
    const newFieldStates: Record<string, FieldState> = {};

    // Product Name validation
    if (!formData.product_name.trim()) {
      newErrors.product_name = 'Product name is required';
      newFieldStates.product_name = { state: 'error', message: 'Product name is required' };
    } else {
      newFieldStates.product_name = { state: 'valid' };
    }

    // SKU validation
    if (!formData.sku.trim()) {
      newErrors.sku = 'SKU is required';
      newFieldStates.sku = { state: 'error', message: 'SKU is required' };
    } else {
      newFieldStates.sku = { state: 'valid' };
    }

    // Category validation
    if (!formData.category) {
      newErrors.category = 'Category is required';
      newFieldStates.category = { state: 'error', message: 'Category is required' };
    } else {
      newFieldStates.category = { state: 'valid' };
    }

    // Price validation
    if (formData.price === '' || (formData.price as number) < 0) {
      newErrors.price = 'Valid price is required';
      newFieldStates.price = { state: 'error', message: 'Valid price is required' };
    } else {
      newFieldStates.price = { state: 'valid' };
    }

    // Stock quantity validation
    if (formData.stock_quantity === '' || (formData.stock_quantity as number) < 0) {
      newErrors.stock_quantity = 'Valid stock quantity is required';
      newFieldStates.stock_quantity = { state: 'error', message: 'Valid stock quantity is required' };
    } else {
      newFieldStates.stock_quantity = { state: 'valid' };
    }

    // Update field states for other fields
    Object.keys(formData).forEach(key => {
      if (!newFieldStates[key]) {
        if (formData[key as keyof ProductFormData]) {
          newFieldStates[key] = { state: 'valid' };
        } else {
          newFieldStates[key] = { state: 'default' };
        }
      }
    });

    setErrors(newErrors);
    setFieldStates(newFieldStates);

    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleTextChange = useCallback((field: keyof ProductFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleNumberChange = useCallback((field: keyof ProductFormData, value: string) => {
    if (value === '') {
      setFormData(prev => ({ ...prev, [field]: '' }));
    } else {
      const numValue = parseFloat(value);
      if (!isNaN(numValue)) {
        setFormData(prev => ({ ...prev, [field]: numValue }));
      }
    }
  }, []);

  const handleImageUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const newImages = Array.from(files);
    setUploadedImages(prev => [...prev, ...newImages]);
  }, []);

  const removeImage = useCallback((index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  }, []);

  const addTag = useCallback((newTag: string) => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      return true;
    }
    return false;
  }, [formData.tags]);

  const removeTag = useCallback((tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  }, []);

  const generateSKU = useCallback(() => {
    const prefix = formData.category ? formData.category.substring(0, 3).toUpperCase() : 'PRO';
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    const sku = `${prefix}-${random}`;
    
    setFormData(prev => ({ ...prev, sku }));
    setFieldStates(prev => ({
      ...prev,
      sku: { state: 'valid' }
    }));
  }, [formData.category]);

  const handleFocus = useCallback((fieldName: string) => {
    setFieldStates(prev => ({
      ...prev,
      [fieldName]: { ...prev[fieldName], state: 'focused' }
    }));
  }, []);

  const handleBlur = useCallback((fieldName: string, value: any) => {
    let isValid = true;
    let message = '';

    switch (fieldName) {
      case 'product_name':
        isValid = !!value && String(value).trim().length > 0;
        message = isValid ? '' : 'Product name is required';
        break;
      case 'sku':
        isValid = !!value && String(value).trim().length > 0;
        message = isValid ? '' : 'SKU is required';
        break;
      case 'category':
        isValid = !!value;
        message = isValid ? '' : 'Category is required';
        break;
      case 'price':
        isValid = value !== '' && Number(value) >= 0;
        message = isValid ? '' : 'Valid price is required';
        break;
      case 'stock_quantity':
        isValid = value !== '' && Number(value) >= 0;
        message = isValid ? '' : 'Valid stock quantity is required';
        break;
      default:
        isValid = true;
    }

    const newState = isValid ? 'valid' : 'error';
    
    setFieldStates(prev => ({
      ...prev,
      [fieldName]: { state: newState, message }
    }));

    if (isValid && errors[fieldName]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  }, [errors]);

const submitProduct = async (): Promise<boolean> => {
  if (!validateForm()) {
    return false;
  }

  setIsSubmitting(true);

  try {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      throw new Error('Please log in to create products');
    }

    // Convert empty strings to 0 for number fields
    const processedData = {
      ...formData,
      price: formData.price === '' ? 0 : formData.price,
      compare_price: formData.compare_price === '' ? 0 : formData.compare_price,
      cost: formData.cost === '' ? 0 : formData.cost,
      stock_quantity: formData.stock_quantity === '' ? 0 : formData.stock_quantity,
      low_stock_threshold: formData.low_stock_threshold === '' ? 10 : formData.low_stock_threshold,
      commission_value: formData.commission_value === '' ? 0 : formData.commission_value,
      business_value: formData.business_value === '' ? 0 : formData.business_value,
      weight_kg: formData.weight_kg === '' ? 0 : formData.weight_kg,
      length_cm: formData.length_cm === '' ? 0 : formData.length_cm,
      width_cm: formData.width_cm === '' ? 0 : formData.width_cm,
      height_cm: formData.height_cm === '' ? 0 : formData.height_cm,
    };

    const formDataToSend = new FormData();
    
    // Add product_data JSON
    formDataToSend.append('product_data', JSON.stringify(processedData));
    
    // For updates, add product_id as a separate form field
    if (mode === 'edit' && productId) {
      formDataToSend.append('product_id', productId);
    }
    
    // Add images - POST expects 'images', PUT expects 'new_images'
    if (mode === 'add') {
      // POST endpoint expects 'images'
      uploadedImages.forEach((image, index) => {
        formDataToSend.append('images', image);
      });
    } else if (mode === 'edit') {
      // PUT endpoint expects 'new_images'
      uploadedImages.forEach((image, index) => {
        formDataToSend.append('new_images', image);
      });
      
      // Add imagesToDelete to form data in edit mode
      if (imagesToDelete.length > 0) {
        // Your backend expects string[] but formData.append needs string
        // So we need to append each ID separately or stringify it
        imagesToDelete.forEach((imageId) => {
          formDataToSend.append('images_to_delete', imageId);
        });
      }
    }


    // Use the same endpoint for both create and update
    const endpoint = '/api/admin/products';
    const method = mode === 'edit' ? 'PUT' : 'POST';

    const response = await fetch(endpoint, {
      method,
      body: formDataToSend,
      headers: {
        'Authorization': `Bearer ${session.access_token}`
      }
    });

    const responseText = await response.text();

    
    let result;
    try {
      result = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Failed to parse JSON response:', responseText);
      throw new Error(`Server returned non-JSON response: ${response.status}`);
    }

    if (!response.ok) {
      throw new Error(result.error || `HTTP error! status: ${response.status}`);
    }

    return true;
  } catch (error) {
    console.error('Error submitting product:', error);
    throw error;
  } finally {
    setIsSubmitting(false);
  }
};
  const resetForm = useCallback(() => {
    setFormData({
      product_name: '',
      sku: '',
      description: '',
      price: '',
      compare_price: '',
      cost: '',
      stock_quantity: '',
      low_stock_threshold: '',
      category: '',
      product_status: 'active',
      commission_value: '',
      business_value: '',
      weight_kg: '',
      length_cm: '',
      width_cm: '',
      height_cm: '',
      tags: []
    });
    setUploadedImages([]);
    setErrors({});
    setFieldStates({});
    setExistingImages([]);
    setImagesToDelete([]);
  }, []);

  return {
    formData,
    uploadedImages,
    isSubmitting,
    errors,
    fieldStates,
    categories,
    existingImages,
    imagesToDelete,
    handleTextChange,
    handleNumberChange,
    handleImageUpload,
    removeImage,
    addTag,
    removeTag,
    generateSKU,
    handleFocus,
    handleBlur,
    submitProduct,
    resetForm,
    validateForm,
    removeExistingImage,
    restoreExistingImage,
    setExistingImages
  };
}