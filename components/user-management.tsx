"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Trash2, Users } from "lucide-react"
import { useAuth } from "@/components/auth-context"

interface User {
  id: string
  name: string
  email: string
  role: "owner" | "staff"
  createdAt: Date
  isActive: boolean
  password?: string
}

const mockUsers: User[] = [
  {
    id: "1",
    name: "John Doe",
    email: "owner@shop.com",
    role: "owner",
    createdAt: new Date("2024-01-01"),
    isActive: true,
  },
  {
    id: "2",
    name: "Jane Smith",
    email: "staff@shop.com",
    role: "staff",
    createdAt: new Date("2024-01-15"),
    isActive: true,
  },
  {
    id: "3",
    name: "Mike Johnson",
    email: "mike@shop.com",
    role: "staff",
    createdAt: new Date("2024-02-01"),
    isActive: false,
  },
]

export function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "staff" as "owner" | "staff",
    password: "",
  })
  const { isOwner } = useAuth()

  useEffect(() => {
    const savedUsers = localStorage.getItem("pos_users")
    if (savedUsers) {
      try {
        const parsedUsers = JSON.parse(savedUsers).map((user: any) => ({
          ...user,
          createdAt: new Date(user.createdAt),
        }))
        setUsers(parsedUsers)
      } catch (error) {
        console.error("Error loading users from localStorage:", error)
        setUsers(mockUsers)
      }
    } else {
      setUsers(mockUsers)
    }
  }, [])

  useEffect(() => {
    if (users.length > 0) {
      localStorage.setItem("pos_users", JSON.stringify(users))
    }
  }, [users])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (editingUser) {
      // Update existing user
      setUsers(
        users.map((user) =>
          user.id === editingUser.id
            ? {
                ...user,
                name: formData.name,
                email: formData.email,
                role: formData.role,
                ...(formData.password && { password: formData.password }),
              }
            : user,
        ),
      )
    } else {
      // Add new user
      const newUser: User & { password: string } = {
        id: Date.now().toString(),
        name: formData.name,
        email: formData.email,
        role: formData.role,
        password: formData.password,
        createdAt: new Date(),
        isActive: true,
      }
      setUsers([...users, newUser])
    }

    setFormData({ name: "", email: "", role: "staff", password: "" })
    setShowForm(false)
    setEditingUser(null)
  }

  const handleEdit = (user: User) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      password: "",
    })
    setShowForm(true)
  }

  const handleDelete = (userId: string) => {
    if (confirm("Are you sure you want to delete this user?")) {
      setUsers(users.filter((user) => user.id !== userId))
    }
  }

  const toggleUserStatus = (userId: string) => {
    setUsers(users.map((user) => (user.id === userId ? { ...user, isActive: !user.isActive } : user)))
  }

  const getRoleBadge = (role: string) => {
    return role === "owner" ? (
      <Badge className="bg-primary text-primary-foreground">Owner</Badge>
    ) : (
      <Badge variant="outline">Staff</Badge>
    )
  }

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge className="bg-chart-1 text-foreground">Active</Badge>
    ) : (
      <Badge variant="destructive">Inactive</Badge>
    )
  }

  if (!isOwner()) {
    return (
      <div className="w-full">
        <Card>
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Access Restricted</h3>
            <p className="text-muted-foreground">Only owners can manage user accounts.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="w-full space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">User Management</h2>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* User Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold">{users.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Active Users</p>
              <p className="text-2xl font-bold text-chart-1">{users.filter((u) => u.isActive).length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Staff Members</p>
              <p className="text-2xl font-bold">{users.filter((u) => u.role === "staff").length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit User Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingUser ? "Edit User" : "Add New User"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter full name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Enter email address"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="role">Role</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value: "owner" | "staff") => setFormData({ ...formData, role: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staff">Staff</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingUser ? "Leave blank to keep current" : "Enter password"}
                    required={!editingUser}
                  />
                </div>
              </div>
              <div className="flex space-x-2">
                <Button type="submit">{editingUser ? "Update User" : "Add User"}</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false)
                    setEditingUser(null)
                    setFormData({ name: "", email: "", role: "staff", password: "" })
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{getRoleBadge(user.role)}</TableCell>
                  <TableCell>{getStatusBadge(user.isActive)}</TableCell>
                  <TableCell>{user.createdAt.toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleEdit(user)}
                        className="h-8 w-8 cursor-pointer hover:bg-accent"
                        title="Edit user"
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant={user.isActive ? "destructive" : "default"}
                        onClick={() => toggleUserStatus(user.id)}
                        className="h-8 w-8 cursor-pointer hover:opacity-80"
                        title={user.isActive ? "Deactivate user" : "Activate user"}
                      >
                        {user.isActive ? <Trash2 className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                      </Button>
                      {user.role !== "owner" && (
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleDelete(user.id)}
                          className="h-8 w-8 cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                          title="Delete user permanently"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
