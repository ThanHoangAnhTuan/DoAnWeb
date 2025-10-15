import { Injectable } from '@angular/core';
import { from, Observable, map, throwError } from 'rxjs';
import { Employee, EmployeeResponse } from '../../models/employee.model';
import { getSupabaseClient, getSupabaseAdminClient } from '../../config/supabase.config';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private readonly supabase = getSupabaseClient();
  private readonly supabaseAdmin = getSupabaseAdminClient();

  getEmployees(page: number = 1, limit: number = 10): Observable<EmployeeResponse> {
    const from_index = (page - 1) * limit;
    const to_index = from_index + limit - 1;

    return from(
      this.supabase
        .from('profiles')
        .select('id, full_name, email, role', { count: 'exact' })
        .in('role', ['admin', 'staff'])
        .range(from_index, to_index)
    ).pipe(
      map(({ data, error, count }) => {
        console.log("data: ", data);
        
        if (error) throw error;
        const employees = data?.map(profile => ({
          id: profile.id,
          name: profile.full_name,
          email: profile.email,
          role: profile.role
        })) || [];
        return {
          data: employees as Employee[],
          pagination: {
            page,
            limit,
            total: count || 0,
            totalPages: Math.ceil((count || 0) / limit)
          }
        };
      })
    );
  }

  getEmployeeById(id: string): Observable<Employee> {
    return from(
      this.supabase
        .from('profiles')
        .select('id, full_name, email, role')
        .eq('id', id)
        .single()
    ).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return {
          id: data.id,
          name: data.full_name,
          email: data.email,
          role: data.role
        } as Employee;
      })
    );
  }

  createEmployee(employee: Omit<Employee, 'id'> & { password: string }): Observable<Employee> {
    return from(
      (async () => {

        // Step 1: Create auth user using admin client
        const { data: authData, error: authError } = await this.supabaseAdmin.auth.admin.createUser({
          email: employee.email,
          password: employee.password,
          email_confirm: true,
          user_metadata: {
            full_name: employee.name,
            role: employee.role
          }
        });

        if (authError) throw authError;
        if (!authData.user) throw new Error('Failed to create user');

        // Step 2: Update profile in profiles table
        const { data: profileData, error: profileError } = await this.supabaseAdmin
          .from('profiles')
          .update({
            full_name: employee.name,
            role: employee.role
          })
          .eq('id', authData.user.id)
          .select('id, full_name, email, role')
          .single();

        if (profileError) {
          // Rollback: delete auth user if profile update fails
          await this.supabaseAdmin.auth.admin.deleteUser(authData.user.id);
          throw profileError;
        }

        // Convert full_name to name for Employee model
        return {
          id: profileData.id,
          name: profileData.full_name,
          email: profileData.email,
          role: profileData.role
        } as Employee;
      })()
    );
  }

  updateEmployee(id: string, employee: Partial<Employee> & { password?: string }): Observable<Employee> {
    return from(
      (async () => {
        // Step 1: Update auth user if email or password is provided
        if (employee.email || employee.password) {
          const updateData: any = {};
          if (employee.email) updateData.email = employee.email;
          if (employee.password) updateData.password = employee.password;

          const { error: authError } = await this.supabaseAdmin.auth.admin.updateUserById(
            id,
            updateData
          );

          if (authError) throw authError;
        }

        // Step 2: Update user metadata if name or role is provided
        if (employee.name || employee.role) {
          const metadata: any = {};
          if (employee.name) metadata.full_name = employee.name;
          if (employee.role) metadata.role = employee.role;

          const { error: metadataError } = await this.supabaseAdmin.auth.admin.updateUserById(
            id,
            { user_metadata: metadata }
          );

          if (metadataError) throw metadataError;
        }

        // Step 3: Update profile in profiles table
        const updateData: any = {};
        if (employee.name) updateData.full_name = employee.name;
        if (employee.email) updateData.email = employee.email;
        if (employee.role) updateData.role = employee.role;

        const { data: profileData, error: profileError } = await this.supabaseAdmin
          .from('profiles')
          .update(updateData)
          .eq('id', id)
          .select('id, full_name, email, role')
          .single();

        if (profileError) throw profileError;

        return {
          id: profileData.id,
          name: profileData.full_name,
          email: profileData.email,
          role: profileData.role
        } as Employee;
      })()
    );
  }

  deleteEmployee(id: string): Observable<void> {
    return from(
      this.supabaseAdmin.auth.admin.deleteUser(id)
    ).pipe(
      map(({ error }) => {
        if (error) throw error;
        return;
      })
    );
  }
}