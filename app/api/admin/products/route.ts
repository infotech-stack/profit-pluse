// app/api/admin/products/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with proper error handling
const getSupabase = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }

  return createClient(supabaseUrl, supabaseServiceKey);
};

// Helper to get user from JWT token
async function getUserIdFromToken(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  const supabase = getSupabase();

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      console.error('Auth error:', error);
      return null;
    }
    return user.id;
  } catch (error) {
    console.error('Token validation error:', error);
    return null;
  }
}

// Helper to check if user is admin
async function isUserAdmin(userId: string) {
  const supabase = getSupabase();
  
  const { data: adminProfile, error } = await supabase
    .from('admin_profiles')
    .select('role')
    .eq('user_id', userId)
    .single();

  if (error || !adminProfile) {
    return false;
  }

  return adminProfile.role === 'admin';
}

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabase();
    
    // Check authentication
    const userId = await getUserIdFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userIsAdmin = await isUserAdmin(userId);
    if (!userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }
    
    // First, try to fetch products with images using the relationship
    const { data: products, error } = await supabase
      .from('products')
      .select(`
        *,
        product_images (*)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error with relationship:', error);
      
      // If relationship fails, fetch products and images separately
      return await fetchProductsSeparately(supabase);
    }

    return NextResponse.json({ 
      success: true,
      products: products || [] 
    });
  } catch (error) {
    console.error('Error in GET products:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Fallback function if relationship doesn't work
async function fetchProductsSeparately(supabase: any) {
  try {
    // Fetch products first
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (productsError) {
      throw new Error(`Failed to fetch products: ${productsError.message}`);
    }

    if (!products || products.length === 0) {
      return NextResponse.json({ 
        success: true,
        products: [] 
      });
    }

    // Fetch all product images
    const productIds = products.map((p: { id: any; }) => p.id);
    const { data: productImages, error: imagesError } = await supabase
      .from('product_images')
      .select('*')
      .in('product_id', productIds);

    if (imagesError) {
      console.error('Error fetching product images:', imagesError);
      // Return products without images
      return NextResponse.json({ 
        success: true,
        products: products.map((product: any) => ({
          ...product,
          product_images: []
        }))
      });
    }

    // Combine products with their images
    const productsWithImages = products.map((product: { id: any; }) => {
      const images = productImages?.filter((img: { product_id: any; }) => img.product_id === product.id) || [];
      return {
        ...product,
        product_images: images
      };
    });

    return NextResponse.json({ 
      success: true,
      products: productsWithImages 
    });
  } catch (error) {
    console.error('Error in fetchProductsSeparately:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 400 }
    );
  }
}

export async function POST(request: NextRequest) {
  let supabase;
  
  try {
    supabase = getSupabase();
    
    // Check authentication
    const userId = await getUserIdFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userIsAdmin = await isUserAdmin(userId);
    if (!userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    // Check if the request is form data
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Invalid content type. Expected multipart/form-data' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    
    // Get product data from form
    const productDataJson = formData.get('product_data') as string;
    if (!productDataJson) {
      return NextResponse.json({ error: 'Missing product data' }, { status: 400 });
    }

    let productData;
    try {
      productData = JSON.parse(productDataJson);
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON in product data' }, { status: 400 });
    }
    
    // Validate required fields
    if (!productData.product_name || !productData.sku) {
      return NextResponse.json({ error: 'Product name and SKU are required' }, { status: 400 });
    }

    // Get images from form
    const images = formData.getAll('images') as File[];

    // 1. Insert product into database
    const productInsertData = {
      product_name: productData.product_name,
      sku: productData.sku,
      category: productData.category || null,
      description: productData.description || null,
      tags: productData.tags || [],
      price: productData.price || 0,
      compare_price: productData.compare_price || 0,
      cost: productData.cost || 0,
      commission_value: productData.commission_value || 0,
      business_value: productData.business_value || 0,
      stock_quantity: productData.stock_quantity || 0,
      low_stock_threshold: productData.low_stock_threshold || 10,
      product_status: productData.product_status || 'active',
      weight_kg: productData.weight_kg || 0,
      length_cm: productData.length_cm || 0,
      width_cm: productData.width_cm || 0,
      height_cm: productData.height_cm || 0,
      created_by: userId
    };

    const { data: product, error: productError } = await supabase
      .from('products')
      .insert([productInsertData])
      .select()
      .single();

    if (productError) {
      console.error('Product insertion error:', productError);
      return NextResponse.json(
        { 
          error: 'Failed to create product', 
          details: productError.message,
          code: productError.code
        },
        { status: 400 }
      );
    }

    // 2. Upload images to Supabase Storage and save to database
    const imageRecords = [];
    
    if (images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        
        // Validate image file
        if (!image.type.startsWith('image/')) {
          console.warn(`Skipping non-image file: ${image.name}`);
          continue;
        }

        // Check file size (5MB limit)
        if (image.size > 5 * 1024 * 1024) {
          console.warn(`Skipping large image: ${image.name}`);
          continue;
        }

        const fileExt = image.name.split('.').pop();
        const fileName = `${product.id}/${Date.now()}-${i}.${fileExt}`;
        
        try {
          // Upload image to Supabase Storage
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(fileName, image);

          if (uploadError) {
            console.error('Image upload error:', uploadError);
            continue; // Skip this image but continue with others
          }

          // Get public URL
          const { data: { publicUrl } } = supabase.storage
            .from('product-images')
            .getPublicUrl(fileName);

          // Prepare image record for database
          imageRecords.push({
            product_id: product.id,
            image_url: publicUrl,
            image_name: image.name,
            image_size: image.size,
            is_primary: i === 0, // First image is primary
            display_order: i + 1
          });

        } catch (uploadError) {
          console.error('Error uploading image:', uploadError);
          continue;
        }
      }

      // Insert image records into database
      if (imageRecords.length > 0) {
        const { error: imagesError } = await supabase
          .from('product_images')
          .insert(imageRecords);

        if (imagesError) {
          console.error('Image records insertion error:', imagesError);
          // Don't fail the whole request if images fail
        }
      }
    }

    // 3. Fetch the complete product (try with relationship first, then fallback)
    let completeProduct;
    
    // Try to fetch with relationship
    const { data: productWithImages, error: fetchError } = await supabase
      .from('products')
      .select(`
        *,
        product_images (*)
      `)
      .eq('id', product.id)
      .single();

    if (!fetchError) {
      completeProduct = productWithImages;
    } else {
      // If relationship fails, fetch separately
      const { data: productData } = await supabase
        .from('products')
        .select('*')
        .eq('id', product.id)
        .single();

      const { data: productImages } = await supabase
        .from('product_images')
        .select('*')
        .eq('product_id', product.id);

      completeProduct = {
        ...productData,
        product_images: productImages || []
      };
    }

    return NextResponse.json({
      success: true,
      product: completeProduct || product,
      message: 'Product created successfully',
      imagesUploaded: imageRecords.length
    });

  } catch (error) {
    console.error('Unexpected error in API route:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  let supabase;
  
  try {
    supabase = getSupabase();
    
    // Check authentication
    const userId = await getUserIdFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userIsAdmin = await isUserAdmin(userId);
    if (!userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    // Check if the request is form data
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Invalid content type. Expected multipart/form-data' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    
    // Get product ID and data from form
    const productId = formData.get('product_id') as string;
    const productDataJson = formData.get('product_data') as string;
    
    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    if (!productDataJson) {
      return NextResponse.json({ error: 'Missing product data' }, { status: 400 });
    }

    let productData;
    try {
      productData = JSON.parse(productDataJson);
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON in product data' }, { status: 400 });
    }
    
    // Validate required fields
    if (!productData.product_name || !productData.sku) {
      return NextResponse.json({ error: 'Product name and SKU are required' }, { status: 400 });
    }

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError || !existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Get new images from form
    const newImages = formData.getAll('new_images') as File[];
    const imagesToDelete = formData.getAll('images_to_delete') as string[];

    // 1. Update product in database
    const productUpdateData = {
      product_name: productData.product_name,
      sku: productData.sku,
      category: productData.category || null,
      description: productData.description || null,
      tags: productData.tags || [],
      price: productData.price || 0,
      compare_price: productData.compare_price || 0,
      cost: productData.cost || 0,
      commission_value: productData.commission_value || 0,
      business_value: productData.business_value || 0,
      stock_quantity: productData.stock_quantity || 0,
      low_stock_threshold: productData.low_stock_threshold || 10,
      product_status: productData.product_status || 'active',
      weight_kg: productData.weight_kg || 0,
      length_cm: productData.length_cm || 0,
      width_cm: productData.width_cm || 0,
      height_cm: productData.height_cm || 0,
      updated_at: new Date().toISOString()
    };

    const { data: updatedProduct, error: updateError } = await supabase
      .from('products')
      .update(productUpdateData)
      .eq('id', productId)
      .select()
      .single();

    if (updateError) {
      console.error('Product update error:', updateError);
      return NextResponse.json(
        { 
          error: 'Failed to update product', 
          details: updateError.message,
          code: updateError.code
        },
        { status: 400 }
      );
    }

    // 2. Handle image deletions
    if (imagesToDelete.length > 0) {
      for (const imageId of imagesToDelete) {
        // Get image record to delete from storage
        const { data: imageRecord, error: fetchImageError } = await supabase
          .from('product_images')
          .select('*')
          .eq('id', imageId)
          .single();

        if (!fetchImageError && imageRecord) {
          // Extract file path from URL
          const url = new URL(imageRecord.image_url);
          const filePath = url.pathname.split('/').slice(2).join('/'); // Remove /object/product-images/ prefix
          
          // Delete from storage
          await supabase.storage
            .from('product-images')
            .remove([filePath]);
        }

        // Delete from database
        await supabase
          .from('product_images')
          .delete()
          .eq('id', imageId);
      }
    }

    // 3. Upload new images to Supabase Storage and save to database
    const newImageRecords = [];
    
    if (newImages.length > 0) {
      // Get current highest display order
      const { data: currentImages } = await supabase
        .from('product_images')
        .select('display_order')
        .eq('product_id', productId)
        .order('display_order', { ascending: false })
        .limit(1);

      let nextDisplayOrder = currentImages && currentImages.length > 0 
        ? currentImages[0].display_order + 1 
        : 1;

      for (let i = 0; i < newImages.length; i++) {
        const image = newImages[i];
        
        // Validate image file
        if (!image.type.startsWith('image/')) {
          console.warn(`Skipping non-image file: ${image.name}`);
          continue;
        }

        // Check file size (5MB limit)
        if (image.size > 5 * 1024 * 1024) {
          console.warn(`Skipping large image: ${image.name}`);
          continue;
        }

        const fileExt = image.name.split('.').pop();
        const fileName = `${productId}/${Date.now()}-${i}.${fileExt}`;
        
        try {
          // Upload image to Supabase Storage
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(fileName, image);

          if (uploadError) {
            console.error('Image upload error:', uploadError);
            continue; // Skip this image but continue with others
          }

          // Get public URL
          const { data: { publicUrl } } = supabase.storage
            .from('product-images')
            .getPublicUrl(fileName);

          // Prepare image record for database
          newImageRecords.push({
            product_id: productId,
            image_url: publicUrl,
            image_name: image.name,
            image_size: image.size,
            is_primary: false, // Don't set new images as primary by default
            display_order: nextDisplayOrder + i
          });

        } catch (uploadError) {
          console.error('Error uploading image:', uploadError);
          continue;
        }
      }

      // Insert new image records into database
      if (newImageRecords.length > 0) {
        const { error: imagesError } = await supabase
          .from('product_images')
          .insert(newImageRecords);

        if (imagesError) {
          console.error('New image records insertion error:', imagesError);
          // Don't fail the whole request if images fail
        }
      }
    }

    // 4. Set primary image if specified
    if (productData.primary_image_id) {
      // First, reset all images to non-primary
      await supabase
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', productId);

      // Then set the specified image as primary
      await supabase
        .from('product_images')
        .update({ is_primary: true })
        .eq('id', productData.primary_image_id)
        .eq('product_id', productId);
    }

    // 5. Fetch the complete updated product
    let completeProduct;
    
    // Try to fetch with relationship
    const { data: productWithImages, error: fetchProductError } = await supabase
      .from('products')
      .select(`
        *,
        product_images (*)
      `)
      .eq('id', productId)
      .single();

    if (!fetchProductError) {
      completeProduct = productWithImages;
    } else {
      // If relationship fails, fetch separately
      const { data: productData } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();

      const { data: productImages } = await supabase
        .from('product_images')
        .select('*')
        .eq('product_id', productId);

      completeProduct = {
        ...productData,
        product_images: productImages || []
      };
    }

    return NextResponse.json({
      success: true,
      product: completeProduct,
      message: 'Product updated successfully',
      newImagesUploaded: newImageRecords.length,
      imagesDeleted: imagesToDelete.length
    });

  } catch (error) {
    console.error('Unexpected error in PUT route:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabase();
    
    // Check authentication
    const userId = await getUserIdFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userIsAdmin = await isUserAdmin(userId);
    if (!userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    // Get product ID from URL search params
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('id');

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError || !existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // 1. Get all product images for deletion from storage
    const { data: productImages, error: imagesError } = await supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId);

    if (!imagesError && productImages && productImages.length > 0) {
      // Delete images from storage
      for (const image of productImages) {
        try {
          const url = new URL(image.image_url);
          const filePath = url.pathname.split('/').slice(2).join('/');
          
          await supabase.storage
            .from('product-images')
            .remove([filePath]);
        } catch (storageError) {
          console.error('Error deleting image from storage:', storageError);
          // Continue with deletion even if storage deletion fails
        }
      }

      // Delete image records from database
      await supabase
        .from('product_images')
        .delete()
        .eq('product_id', productId);
    }

    // 2. Delete the product
    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (deleteError) {
      console.error('Product deletion error:', deleteError);
      return NextResponse.json(
        { 
          error: 'Failed to delete product', 
          details: deleteError.message 
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Product deleted successfully',
      deletedProductId: productId
    });

  } catch (error) {
    console.error('Unexpected error in DELETE route:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}