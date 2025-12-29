// app/api/driver/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const driverId = searchParams.get('driver_id');
    
    if (!driverId) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Fetch all assignments for the driver
    const { data: assignments, error } = await supabase
      .from('driver_assignments')
      .select('*')
      .eq('driver_id', driverId);

    if (error) throw error;

    // Fetch today's deliveries
    const { data: todayDeliveries } = await supabase
      .from('driver_assignments')
      .select('*')
      .eq('driver_id', driverId)
      .eq('status', 'delivered')
      .gte('actual_delivery_time', today.toISOString())
      .lt('actual_delivery_time', tomorrow.toISOString());

    // Calculate statistics
    const totalAssignments = assignments?.length || 0;
    const pendingAssignments = assignments?.filter(a => 
      ['assigned', 'accepted'].includes(a.status)
    ).length || 0;
    
    const inProgress = assignments?.filter(a => 
      ['picked_up', 'out_for_delivery'].includes(a.status)
    ).length || 0;
    
    const delivered = assignments?.filter(a => 
      a.status === 'delivered'
    ).length || 0;

    const successRate = totalAssignments > 0 
      ? Math.round((delivered / totalAssignments) * 100) 
      : 0;

    const stats = {
      totalAssignments,
      pendingAssignments,
      inProgress,
      delivered,
      successRate,
      todayDeliveries: todayDeliveries?.length || 0
    };

    return NextResponse.json({
      success: true,
      stats
    });

  } catch (error: any) {
    console.error('Stats fetch error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}