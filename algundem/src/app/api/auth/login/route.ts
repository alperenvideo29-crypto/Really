import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, getSessionCookieOptions } from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi girin."),
  password: z.string().min(6, "Şifre en az 6 karakter olmalıdır."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "E-posta veya şifre formatı geçersiz." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "E-posta veya şifre hatalı." },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!isValid) {
      await prisma.systemLog.create({
        data: {
          level: "WARN",
          module: "AUTH",
          message: `Başarısız giriş denemesi: ${email}`,
        },
      });
      return NextResponse.json(
        { error: "E-posta veya şifre hatalı." },
        { status: 401 }
      );
    }

    const token = createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    await prisma.systemLog.create({
      data: {
        level: "INFO",
        module: "AUTH",
        message: `Yönetim paneline giriş yapıldı: ${user.email} (${user.role})`,
        userId: user.id,
      },
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set(getSessionCookieOptions(token));
    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: "Giriş işlemi sırasında sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
