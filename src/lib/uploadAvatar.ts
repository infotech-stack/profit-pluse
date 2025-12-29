// utils/uploadAvatar.ts
import { SupabaseClient } from '@supabase/supabase-js';

export async function uploadAvatar(
  supabase: SupabaseClient, 
  file: File, 
  userId: string
): Promise<string> {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

  

    // First, try to delete existing avatar if it exists
    try {
      const { error: deleteError } = await supabase.storage
        .from('avatars')
        .remove([`avatars/${userId}.jpg`, `avatars/${userId}.png`, `avatars/${userId}.jpeg`]);
      
      if (deleteError && deleteError.message !== 'Object not found') {
        console.warn('Error deleting old avatar:', deleteError);
      }
    } catch (deleteError) {
      console.warn('Could not delete old avatar:', deleteError);
    }

    // Upload the new file
    const { error: uploadError, data: uploadData } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, {
        upsert: true,
        cacheControl: '3600',
        contentType: file.type
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

  

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);


    
    return urlData.publicUrl;

  } catch (error) {
    console.error('Error in uploadAvatar:', error);
    throw error;
  }
}