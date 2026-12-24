"use client";
import * as React from "react";
import { useState } from "react";

export interface TenantUser {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}
export interface UserViewerProps {
  /** Users to show in the table */
  users: TenantUser[];
  /** Roles a user can be changed to */
  availableRoles: string[];
  /** Shows the role dropdown and remove button when true */
  canEditUsers: boolean;
  /** Called when a role is changed. The role select is only editable when this is set */
  onRoleUpdate?: (userId: string, newRole: string) => void | Promise<void>;
  /** Called after the user confirms the removal. The remove button only shows when this is set */
  onRemoveUser?: (userId: string) => void | Promise<void>;
  /** Additional CSS classes */
  className?: string;
}

import Button from "../base/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../base/card";
import Select from "../base/select";

function UserViewer(props: UserViewerProps) {
  const [searchQuery, setSearchQuery] = useState(() => "");

  const [isUpdating, setIsUpdating] = useState(() => ({}));

  const [selectClassName, setSelectClassName] = useState(() => "w-full");

  function getInitials(firstName: string, lastName: string) {
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
  }

  function description() {
    return props.canEditUsers
      ? "View and manage users in your organization"
      : "View users in your organization";
  }

  function canEditRoles() {
    return Boolean(props.canEditUsers && props.onRoleUpdate);
  }

  function canRemove() {
    return Boolean(props.canEditUsers && props.onRemoveUser);
  }

  function roleOptions() {
    return props.availableRoles.map((role) => ({
      value: role,
      label: role,
    }));
  }

  function filteredUsers() {
    if (!searchQuery.trim()) return props.users;
    const query = searchQuery.toLowerCase();
    return props.users.filter(
      (user) =>
        user.firstName.toLowerCase().includes(query) ||
        user.lastName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.role.toLowerCase().includes(query)
    );
  }

  function handleSearchInput(event: any) {
    setSearchQuery(event.target.value);
  }

  function isRowUpdating(userId: string) {
    return Boolean((isUpdating as any)[userId]);
  }

  function setUpdating(userId: string, value: boolean) {
    setIsUpdating({
      ...isUpdating,
      [userId]: value,
    });
  }

  async function handleRoleUpdate(userId: string, newRole: string) {
    if (!props.onRoleUpdate) return;
    setUpdating(userId, true);
    try {
      await props.onRoleUpdate(userId, newRole);
    } catch (error) {
      console.error("Failed to update role:", error);
    } finally {
      setUpdating(userId, false);
    }
  }

  async function handleRemoveUser(userId: string) {
    if (!props.onRemoveUser) return;
    const confirmed = (globalThis as any).confirm(
      "Are you sure you want to remove this user from the organization?"
    );
    if (!confirmed) return;
    setUpdating(userId, true);
    try {
      await props.onRemoveUser(userId);
    } catch (error) {
      console.error("Failed to remove user:", error);
    } finally {
      setUpdating(userId, false);
    }
  }

  return (
    <Card className={`w-full max-w-6xl ${props.className || ""}`}>
      <CardHeader>
        <CardTitle>Team Members</CardTitle>
        <CardDescription>{description()}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6" data-omnibase="">
          <label className="label sr-only" htmlFor="search" data-omnibase="">
            Search users
          </label>
          <div className="relative" data-omnibase="">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              data-omnibase=""
            >
              <title data-omnibase="">search icon</title>
              <path d="m21 21-4.34-4.34" data-omnibase="" />
              <circle cx="11" cy="11" r="8" data-omnibase="" />
            </svg>
            <input
              id="search"
              className="input pl-10"
              type="text"
              placeholder="Search by name, email, or role..."
              data-omnibase=""
              value={searchQuery}
              onInput={(event) => handleSearchInput(event)}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground" data-omnibase="">
            Showing {filteredUsers().length} of {props.users.length} users
          </p>
        </div>
        {filteredUsers().length > 0 ? (
          <div className="overflow-hidden rounded-lg border" data-omnibase="">
            <div className="table-container" data-omnibase="">
              <table className="table" data-omnibase="">
                <thead data-omnibase="">
                  <tr data-omnibase="">
                    <th className="w-75" data-omnibase="">
                      User
                    </th>
                    <th data-omnibase="">Email</th>
                    <th className="w-45" data-omnibase="">
                      Role
                    </th>
                    {canRemove() ? (
                      <th className="w-25 text-right" data-omnibase="">
                        Actions
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody data-omnibase="">
                  {filteredUsers()?.map((user) => (
                    <tr data-omnibase="" key={user.userId}>
                      <td className="font-medium" data-omnibase="">
                        <div
                          className="flex items-center gap-3"
                          data-omnibase=""
                        >
                          <span className="avatar" data-omnibase="">
                            <span data-omnibase="">
                              {getInitials(user.firstName, user.lastName)}
                            </span>
                          </span>
                          <div data-omnibase="">
                            <div
                              className="font-medium"
                              data-omnibase=""
                            >{`${user.firstName} ${user.lastName}`}</div>
                            <div
                              className="text-xs text-muted-foreground md:hidden"
                              data-omnibase=""
                            >
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="hidden md:table-cell" data-omnibase="">
                        {user.email}
                      </td>
                      <td data-omnibase="">
                        {canEditRoles() ? (
                          <Select
                            className={selectClassName}
                            options={roleOptions()}
                            value={user.role}
                            disabled={isRowUpdating(user.userId)}
                            onChange={(newRole) =>
                              handleRoleUpdate(user.userId, newRole)
                            }
                          />
                        ) : (
                          <span
                            className="text-sm font-medium capitalize"
                            data-omnibase=""
                          >
                            {user.role}
                          </span>
                        )}
                      </td>
                      {canRemove() ? (
                        <td className="text-right" data-omnibase="">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(event) => handleRemoveUser(user.userId)}
                            disabled={isRowUpdating(user.userId)}
                          >
                            <svg
                              className="size-4"
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="2"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              data-omnibase=""
                            >
                              <title data-omnibase="">remove user icon</title>
                              <path
                                d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                                data-omnibase=""
                              />
                              <circle cx="9" cy="7" r="4" data-omnibase="" />
                              <line
                                x1="17"
                                x2="22"
                                y1="8"
                                y2="13"
                                data-omnibase=""
                              />
                              <line
                                x1="22"
                                x2="17"
                                y1="8"
                                y2="13"
                                data-omnibase=""
                              />
                            </svg>
                            <span className="sr-only" data-omnibase="">
                              Remove user
                            </span>
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border py-12 text-center" data-omnibase="">
            <p className="text-muted-foreground" data-omnibase="">
              {searchQuery ? (
                <>No users found matching your search</>
              ) : (
                <>No users in this organization yet</>
              )}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default UserViewer;
