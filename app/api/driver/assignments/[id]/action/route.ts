// app/api/driver/assignments/[id]/action/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }  
) {
  try {
      // Await the params Promise first
    const resolvedParams = await params;
    const assignmentId = resolvedParams.id;
    
    const { action, notes, driver_id } = await request.json();
    
    if (!['accept', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Call the stored procedure
    const { data, error } = await supabase.rpc('handle_driver_assignment_action', {
      p_assignment_id: assignmentId,
      p_driver_id: driver_id,
      p_action: action,
      p_notes: notes || null
    });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: `Assignment ${action}ed successfully`
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Action failed' },
      { status: 500 }
    );
  }
}