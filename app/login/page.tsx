'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { authClient } from '@/lib/auth'

interface LoginForm {
  email: string
  password: string
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>()

  async function onSubmit(data: LoginForm) {
    setIsLoading(true)
    setFormError(null)

    try {
      const result = await authClient.signIn.email({
        email: data.email,
        password: data.password,
      })

      if (result?.error) {
        setFormError('Credenciales incorrectas. Verificá tu correo y contraseña.')
      }
      // On success: proxy.ts will handle the redirect based on role
      // No manual router.push() needed — proxy intercepts the next request
    } catch {
      setFormError('No se pudo conectar al servidor. Intentá de nuevo en unos segundos.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold leading-tight text-zinc-900">
            Bienvenido
          </h1>
          <p className="mt-2 text-base font-normal text-zinc-600">
            Ingresá tus credenciales para continuar
          </p>
        </div>

        <Card className="bg-white shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardContent className="space-y-4 pt-6">
              {/* Email field */}
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email', {
                    required: 'Este campo es obligatorio.',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Ingresá un correo electrónico válido.',
                    },
                  })}
                />
                {errors.email && (
                  <p id="email-error" className="text-sm text-red-600" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="pr-12"
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    {...register('password', {
                      required: 'Este campo es obligatorio.',
                    })}
                  />
                  <button
                    type="button"
                    className="absolute right-0 top-0 flex h-full min-h-[44px] w-11 items-center justify-center text-zinc-500 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className="text-sm text-red-600" role="alert">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Form-level error */}
              {formError && (
                <p className="text-sm text-red-600" role="alert">
                  {formError}
                </p>
              )}
            </CardContent>

            <CardFooter className="pt-2 pb-6">
              <Button
                type="submit"
                className="w-full min-h-[44px]"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? 'Ingresando…' : 'Iniciar sesión'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
