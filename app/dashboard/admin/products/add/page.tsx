//app/dashboard/admin/products/add/page.tsx

'use client';

import { useState, useEffect, useRef } from 'react';
// NOTE: Assuming this path is correct for your local setup
import { InputField } from '@/app/components/ui/input-field'; 
import { useAddProduct } from '@/src/hooks/useProducts';
import { ProductFormData, Product } from '@/src/types/products';
import {
  FaBoxOpen, FaTags, FaLayerGroup, FaMoneyBillWave,
  FaRulerCombined, FaImages, FaCheckCircle, FaCloudUploadAlt,
  FaBarcode, FaTimes, FaEraser, FaPlus, FaChartLine,
  FaInfoCircle, FaExclamationTriangle, FaPen, FaSave
} from 'react-icons/fa';

interface AddProductProps {
  mode?: 'add' | 'edit';
  productToEdit?: Product;
  onSuccess?: () => void;
  isModal?: boolean;
}

// Helper to define consistent input styles
const baseInputStyle = "w-full px-4 py-3 bg-white border rounded-xl transition-all shadow-sm focus:ring-2";
const defaultInputStyle = "border-slate-300 focus:border-emerald-600 focus:ring-emerald-500/20";
const errorInputStyle = "border-red-500 focus:border-red-600 focus:ring-red-500/20";

export default function AddProduct({ 
  mode = 'add', 
  productToEdit, 
  onSuccess,
  isModal = false 
}: AddProductProps) {
  const {
    formData,
    uploadedImages,
    isSubmitting,
    errors,
    fieldStates,
    categories,
    imagesToDelete,
    handleTextChange,
    handleNumberChange,
    handleImageUpload,
    removeImage,
    addTag,
    removeTag,
    generateSKU,
    removeExistingImage,
    handleFocus,
    handleBlur,
    submitProduct,
    resetForm,
    validateForm,
  } = useAddProduct(mode, productToEdit?.id);
  const [newTag, setNewTag] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());
  const [existingImages, setExistingImages] = useState<Array<{id: string, image_url: string}>>([]);

  // Load product data when in edit mode (Refined)
const hasLoadedEditData = useRef(false);

useEffect(() => {
  // Only run if we're in edit mode and have a product to edit
  if (mode !== 'edit' || !productToEdit) return;
  
  // Don't run if we've already loaded this product's data
  if (hasLoadedEditData.current) return;
  
  // Mark as loaded
  hasLoadedEditData.current = true;
  
  console.log('Loading edit data for product:', productToEdit.id);

  // Update all text/number fields first
  const updates = {
    product_name: productToEdit.product_name || '',
    sku: productToEdit.sku || '',
    description: productToEdit.description || '',
    price: productToEdit.price || '',
    compare_price: productToEdit.compare_price || '',
    cost: productToEdit.cost || '',
    stock_quantity: productToEdit.stock_quantity || '',
    low_stock_threshold: productToEdit.low_stock_threshold || '',
    category: productToEdit.category || '',
    product_status: productToEdit.product_status || 'active',
    commission_value: productToEdit.commission_value || '',
    business_value: productToEdit.business_value || '',
    weight_kg: productToEdit.weight_kg || '',
    length_cm: productToEdit.length_cm || '',
    width_cm: productToEdit.width_cm || '',
    height_cm: productToEdit.height_cm || '',
  };

  // Apply all text updates
  Object.entries(updates).forEach(([key, value]) => {
    handleTextChange(key as keyof ProductFormData, value.toString());
  });

  // Set existing images
  if (productToEdit.product_images) {
    setExistingImages(productToEdit.product_images);
  }
  
  // Handle tags separately to avoid infinite loop
  // We'll handle tags in the next render cycle to avoid state conflicts
  setTimeout(() => {
    // First, check what tags need to be added (that aren't already there)
    const newTags = productToEdit.tags || [];
    const currentTags = formData.tags;
    
    // Remove tags that shouldn't be there
    currentTags.forEach(tag => {
      if (!newTags.includes(tag)) {
        removeTag(tag);
      }
    });
    
    // Add tags that are missing
    setTimeout(() => {
      newTags.forEach(tag => {
        if (!currentTags.includes(tag)) {
          addTag(tag);
        }
      });
    }, 10);
  }, 0);

}, [mode, productToEdit?.id]); // Only depend on mode and product ID

// Reset the ref when we leave edit mode
useEffect(() => {
  if (mode !== 'edit') {
    hasLoadedEditData.current = false;
  }
}, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const allFields = Object.keys(formData);
    setTouchedFields(new Set(allFields));
    
    if (!validateForm()) {
      // Improved error scrolling logic
      const firstErrorKey = Object.keys(errors).find(key => errors[key]);
      if (firstErrorKey) {
        const element = document.querySelector(`[name="${firstErrorKey}"]`) as HTMLElement;
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Optional: Focus the element
        element?.focus();
      }
      return;
    }

    try {
      const success = await submitProduct();
      if (success) {
        setShowSuccess(true);
        resetForm(); // The custom reset in useAddProduct should handle this gracefully
        setTouchedFields(new Set());
        setTimeout(() => {
          setShowSuccess(false);
          if (onSuccess) onSuccess();
        }, 3000);
      }
    } catch (error) {
      console.error('Error submitting product:', error);
      // NOTE: Better error display required here (e.g., Toast)
    }
  };

  const handleAddTag = () => {
    if (addTag(newTag.trim())) setNewTag('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleFieldBlur = (field: keyof ProductFormData, value: any) => {
    handleBlur(field, value);
    setTouchedFields(prev => new Set([...prev, field]));
  };

  const getFieldState = (fieldName: string) => {
    if (!touchedFields.has(fieldName)) return 'default';
    return fieldStates[fieldName]?.state || 'default';
  };

  const getErrorMessage = (fieldName: string) => {
    if (!touchedFields.has(fieldName)) return null;
    return errors[fieldName] || fieldStates[fieldName]?.message;
  };

  const handleReset = () => {
    resetForm();
    setTouchedFields(new Set());
    // For edit mode, re-load the original data to ensure a true "reset"
    if (mode === 'edit' && productToEdit) {
      // Manually trigger the useEffect logic again by using the dependencies
      // Or, re-populate the form fields here (safer approach):
      const formDataFromProduct: ProductFormData = {
        product_name: productToEdit.product_name || '',
        sku: productToEdit.sku || '',
        description: productToEdit.description || '',
        price: productToEdit.price || '',
        compare_price: productToEdit.compare_price|| '',
        cost: productToEdit.cost || '',
        stock_quantity: productToEdit.stock_quantity || '',
        low_stock_threshold: productToEdit.low_stock_threshold|| '',
        category: productToEdit.category || '',
        product_status: productToEdit.product_status || 'active',
        commission_value: productToEdit.commission_value || '',
        business_value: productToEdit.business_value || '',
        weight_kg: productToEdit.weight_kg || '',
        length_cm: productToEdit.length_cm || '',
        width_cm: productToEdit.width_cm|| '',
        height_cm: productToEdit.height_cm || '',
        tags: productToEdit.tags || [],
      };

      Object.entries(formDataFromProduct).forEach(([key, value]) => {
        if (key !== 'tags') {
          handleTextChange(key as keyof ProductFormData, value.toString());
        }
      });
      // Reset tags
      formData.tags.forEach(tag => removeTag(tag));
      productToEdit.tags?.forEach(tag => addTag(tag));
    }
  };

  // Function to determine input classes
  const getInputClasses = (fieldName: string) => {
    return `${baseInputStyle} ${getFieldState(fieldName) === 'error' ? errorInputStyle : defaultInputStyle}`;
  };

  // Component for error message display
  const ErrorMessage = ({ fieldName }: { fieldName: string }) => {
    const message = getErrorMessage(fieldName);
    if (!message) return null;
    return (
      <div className="flex items-center gap-1.5 mt-1.5 animate-fadeIn">
        <FaExclamationTriangle className="text-red-500 text-xs" />
        <p className="text-xs font-medium text-red-600">{message}</p>
      </div>
    );
  };


  return (
    <div className={`${!isModal ? 'min-h-screen py-8' : ''}`}>
      <div className={`${!isModal ? 'max-w-6xl mx-auto' : ''}`}>
        
        {/* Header - Only show when not in modal */}
        {!isModal && (
          <div className="bg-white shadow-xl rounded-2xl p-8 mb-8 border border-slate-200">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-linear-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg shadow-emerald-500/40">
                  {mode === 'add' ? <FaBoxOpen className="text-white text-2xl" /> : <FaPen className="text-white text-2xl" />}
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                    {mode === 'add' ? 'Add New Product' : 'Edit Product: ' + productToEdit?.product_name}
                  </h1>
                  <p className="text-slate-500 mt-1 font-medium">
                    {mode === 'add' 
                      ? 'Complete all fields to seamlessly integrate a new item into your inventory.' 
                      : 'Update the core data, pricing, and images for this catalog entry.'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5 shadow-sm">
                <FaInfoCircle className="text-amber-600" />
                <span className="text-sm text-amber-800 font-medium">
                  Fields marked with <span className="text-red-500">*</span> are required.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Success Notification */}
        {showSuccess && (
          <div className="bg-linear-to-r from-emerald-50 to-emerald-100 border border-emerald-300 rounded-xl p-4 mb-6 flex items-center gap-4 shadow-lg animate-fadeIn">
            <div className="p-2 bg-emerald-100 rounded-full">
              <FaCheckCircle className="text-emerald-700 text-xl" />
            </div>
            <div>
              <p className="text-lg font-bold text-emerald-900">
                {mode === 'add' ? 'Product Added Successfully!' : 'Product Updated Successfully!'}
              </p>
              <p className="text-sm text-emerald-700">
                {mode === 'add' 
                  ? 'Your new product is live in the catalog.' 
                  : 'Changes have been saved.'}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <section className="bg-white shadow-xl border border-slate-200 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                <FaLayerGroup className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">Basic Product Details</h2>
                <p className="text-sm text-slate-600">Name, description, and primary grouping.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              {/* Product Name */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Product Name <span className="text-red-500">*</span></label>
                <InputField
                  type="text"
                  placeholder="e.g., Premium CBD Oil Tincture"
                  value={formData.product_name}
                  onChange={(val) => handleTextChange('product_name', val)}
                  onFocus={() => handleFocus('product_name')}
                  onBlur={() => handleFieldBlur('product_name', formData.product_name)}
                  className={getInputClasses('product_name')}
                />
                <ErrorMessage fieldName="product_name" />
              </div>

              {/* SKU */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-700">SKU (Stock Keeping Unit) <span className="text-red-500">*</span></label>
                  {mode === 'add' && (
                    <button
                      type="button"
                      onClick={generateSKU}
                      className="text-xs px-3 py-1.5 bg-slate-200 text-slate-700 rounded-full hover:bg-slate-300 
                        transition-all flex items-center gap-1.5 font-medium shadow-sm"
                    >
                      <FaBarcode size={10} /> Auto-Generate
                    </button>
                  )}
                </div>
                <InputField
                  type="text"
                  placeholder="Unique product code"
                  value={formData.sku}
                  onChange={(val) => handleTextChange('sku', val)}
                  onFocus={() => handleFocus('sku')}
                  onBlur={() => handleFieldBlur('sku', formData.sku)}
                  className={getInputClasses('sku')}
                />
                <ErrorMessage fieldName="sku" />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Category <span className="text-red-500">*</span></label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={(e) => handleTextChange('category', e.target.value)}
                  onBlur={() => handleFieldBlur('category', formData.category)}
                  className={`${baseInputStyle} ${getFieldState('category') === 'error' ? errorInputStyle : defaultInputStyle} cursor-pointer`}
                >
                  <option value="" disabled>Select or enter a category</option>
                  {[...new Set(categories)].map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  {/* Option to enter new category */}
                  <option value="NEW_CATEGORY_PLACEHOLDER">--- Enter New Category ---</option> 
                </select>
                <ErrorMessage fieldName="category" />
              </div>
              
              {/* Product Status */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Product Status</label>
                <select
                  name="product_status"
                  value={formData.product_status}
                  onChange={(e) => handleTextChange('product_status', e.target.value)}
                  className={`${baseInputStyle} ${defaultInputStyle} cursor-pointer`}
                >
                  <option value="active">Active (Visible)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              {/* Description (Full Width) */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-semibold text-slate-700">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={(e) => handleTextChange('description', e.target.value)}
                  onBlur={() => handleFieldBlur('description', formData.description)}
                  rows={mode === 'edit' ? 4 : 3}
                  className={`${baseInputStyle} ${defaultInputStyle} min-h-[100px]`}
                  placeholder="Detailed product description for your website and team."
                />
              </div>
            </div>
          </section>

          {/* Pricing & Inventory */}
          <section className="bg-white shadow-xl border border-slate-200 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                <FaMoneyBillWave className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">Pricing & Inventory</h2>
                <p className="text-sm text-slate-600">Retail prices, cost, and stock tracking.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
              {['price', 'compare_price', 'cost', 'stock_quantity', 'low_stock_threshold'].map((field) => {
                  const label = field.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                  const isRequired = field === 'price' || field === 'stock_quantity';
                  const isCurrency = field !== 'stock_quantity' && field !== 'low_stock_threshold';

                  return (
                    <div key={field} className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">
                        {label} {isRequired && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative">
                        {isCurrency && (
                            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500 font-bold">$</span>
                        )}
                        <InputField
                          type="number"
                          placeholder="0.00"
                          value={formData[field as keyof ProductFormData]?.toString() || ''}
                          onChange={(val) => handleNumberChange(field as keyof ProductFormData, val)}
                          onBlur={() => handleFieldBlur(field as keyof ProductFormData, formData[field as keyof ProductFormData])}
                          className={getInputClasses(field) + (isCurrency ? ' pl-8' : '')}
                        />
                      </div>
                      <ErrorMessage fieldName={field} />
                    </div>
                  );
              })}
            </div>
          </section>

          {/* Advanced Metrics & Shipping */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Advanced Metrics */}
            <div className="bg-white shadow-xl border border-slate-200 rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                <div className="p-2 bg-amber-50 rounded-lg border border-amber-200">
                  <FaChartLine className="text-amber-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Business Values</h2>
                  <p className="text-sm text-slate-600">Commission & business metrics.</p>
                </div>
              </div>
              <div className="space-y-6">
                {['commission_value', 'business_value'].map((field) => {
                  const label = field.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                  return (
                    <div key={field} className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">{label}</label>
                      <InputField
                        type="number"
                        placeholder="0"
                        value={formData[field as keyof ProductFormData]?.toString() || ''}
                        onChange={(val) => handleNumberChange(field as keyof ProductFormData, val)}
                        className={getInputClasses(field)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shipping Dimensions */}
            <div className="bg-white shadow-xl border border-slate-200 rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                  <FaRulerCombined className="text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Shipping Dimensions</h2>
                  <p className="text-sm text-slate-600">Physical product size for logistics.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                {['weight_kg', 'length_cm', 'width_cm', 'height_cm'].map((field) => {
                  const label = field.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                  const unit = field.includes('kg') ? 'kg' : 'cm';

                  return (
                    <div key={field} className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">{label}</label>
                      <div className="relative">
                        <InputField
                          type="number"
                          placeholder="0.00"
                          value={formData[field as keyof ProductFormData]?.toString() || ''}
                          onChange={(val) => handleNumberChange(field as keyof ProductFormData, val)}
                          className={getInputClasses(field) + ' pr-10'}
                        />
                        <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-sm font-medium">{unit}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Product Images & Tags (Full Width Sections) */}
          
          {/* Product Images */}
          <section className="bg-white shadow-xl border border-slate-200 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                <FaImages className="text-emerald-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">Product Images</h2>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 bg-slate-50 hover:bg-slate-100 transition-colors">
              <input 
                type="file" 
                id="product-images" 
                multiple 
                accept="image/*" 
                onChange={handleImageUpload} 
                className="hidden" 
              />
              
              <div className="flex flex-col items-center justify-center text-center space-y-4">
                <FaCloudUploadAlt className="text-emerald-600 text-4xl" />
                <label htmlFor="product-images" className="text-lg font-bold text-emerald-700 cursor-pointer hover:text-emerald-800">
                  {mode === 'add' ? 'Click to upload images' : 'Click to add more images'}
                </label>
                <p className="text-sm text-slate-600">PNG, JPG, WebP up to 5MB each (Max 5 images)</p>
              </div>

              {/* Image Gallery */}
              <div className="mt-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {/* Existing Images (Edit Mode) */}
                {mode === 'edit' && existingImages.length > 0 && existingImages.map((image) => (
                  <div key={image.id} className="relative group shadow-md hover:shadow-lg transition-all">
                    <img 
                      src={image.image_url} 
                      alt={`Product ${image.id}`} 
                      className="w-full h-32 object-cover rounded-lg border border-slate-200"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => removeExistingImage(image.id)}
                        className="bg-red-500 text-white rounded-full p-2 hover:bg-red-600 shadow-xl"
                        title="Delete image"
                      >
                        <FaTimes size={16} />
                      </button>
                    </div>
                    {imagesToDelete.includes(image.id) && (
                      <div className="absolute inset-0 bg-red-500/20 border-4 border-red-500 rounded-lg flex items-center justify-center">
                        <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-semibold">Marked for Deletion</span>
                      </div>
                    )}
                  </div>
                ))}

                {/* Newly Uploaded Images */}
                {uploadedImages.map((image, idx) => (
                  <div key={`new-${idx}`} className="relative shadow-md hover:shadow-lg transition-all">
                    <img src={URL.createObjectURL(image)} alt={`New product image ${idx + 1}`} className="w-full h-32 object-cover rounded-lg border border-slate-200" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 shadow-lg"
                      title="Remove new image"
                    >
                      <FaTimes size={12} />
                    </button>
                  </div>
                ))}
              </div>
              
              {(mode === 'edit' && existingImages.length + uploadedImages.length === 0) && (
                  <p className="text-center text-sm text-slate-500 mt-6">
                      No images attached. Click above to upload.
                  </p>
              )}
            </div>
          </section>

          {/* Product Tags */}
          <section className="bg-white shadow-xl border border-slate-200 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                <FaTags className="text-emerald-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">Product Tags</h2>
              <p className="text-sm text-slate-600 ml-auto">Use relevant keywords for search and filtering.</p>
            </div>

            <div className="space-y-6">
              <div className="flex gap-4">
                <InputField
                  type="text"
                  placeholder="e.g., organic, gluten-free, new-launch"
                  value={newTag}
                  onChange={setNewTag}
                  onKeyPress={handleKeyPress}
                  className={getInputClasses('tags') + ' flex-1'}
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  disabled={!newTag.trim()}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl
                    flex items-center gap-2 font-semibold transition-colors shadow-md shadow-emerald-500/30 disabled:opacity-50"
                >
                  <FaPlus /> Add Tag
                </button>
              </div>

              <div className="flex flex-wrap gap-3">
                {[...new Set(formData.tags)].map((tag) => (
                  <span
                    key={tag}
                    className="px-4 py-2 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300 flex items-center gap-3 font-semibold text-sm"
                  >
                    #{tag}
                    <button type="button" onClick={() => removeTag(tag)} className="text-emerald-600 hover:text-red-500 transition-colors">
                      <FaTimes size={10} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={handleReset}
              disabled={isSubmitting}
              className="px-8 py-3.5 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 
                text-slate-700 flex items-center gap-3 font-semibold shadow-md transition-colors disabled:opacity-50"
            >
              <FaEraser /> {mode === 'add' ? 'Clear Form' : 'Reset Changes'}
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-8 py-3.5 bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-xl
                flex items-center justify-center gap-3 font-bold transition-all shadow-xl shadow-emerald-500/40 disabled:opacity-50"
            >
              {isSubmitting 
                ? <><FaCloudUploadAlt className='animate-spin' /> Submitting...</>
                : mode === 'add' 
                  ? <><FaSave /> Save New Product</>
                  : <><FaSave /> Update Product</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}