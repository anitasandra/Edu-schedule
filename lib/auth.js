import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import pool from './db';

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        role: { label: 'Role', type: 'text' },
      },
      async authorize(credentials) {
        try {
          const [rows] = await pool.query(
            'SELECT * FROM users WHERE email = ?',
            [credentials.email]
          );
          const user = rows[0];
          if (!user) return null;
          
          const valid = await bcrypt.compare(credentials.password, user.password);
          if (!valid) return null;

          // Validate role if provided
          if (credentials.role && user.role !== credentials.role) {
            return null; // Role mismatch
          }

          // Attach role-specific profile data
          if (user.role === 'student') {
            const [studentRows] = await pool.query(
              'SELECT * FROM students WHERE user_id = ?', [user.id]
            );
            user.studentProfile = studentRows[0];
          } else if (user.role === 'lecturer') {
            const [lecturerRows] = await pool.query(
              'SELECT * FROM lecturers WHERE user_id = ?', [user.id]
            );
            user.lecturerProfile = lecturerRows[0];
          }
          return user;
        } catch (error) {
          console.error('Auth error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.userId = user.id;
        if (user.role === 'student') {
          token.courseId = user.studentProfile?.course_id;
          token.semester = user.studentProfile?.semester;
        }
        if (user.role === 'lecturer') {
          token.lecturerId = user.lecturerProfile?.id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user.role = token.role;
      session.user.userId = token.userId;
      session.user.courseId = token.courseId;
      session.user.semester = token.semester;
      session.user.lecturerId = token.lecturerId;
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  session: { strategy: 'jwt' },
};

// Create and export the handler
const handler = NextAuth(authOptions);
export default handler;
