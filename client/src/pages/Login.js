import React from "react";
import AuthForm from "../components/AuthForm";
import AuthLayout from "./AuthLayout";

const Login = () => (
  <AuthLayout>
    <AuthForm isLogin />
  </AuthLayout>
);

export default Login;
