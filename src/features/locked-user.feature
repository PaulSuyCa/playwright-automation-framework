@SauceDemo
@Login
@LoginError
Feature: Acceso de usuarios bloqueados en SauceDemo

  Scenario: Un usuario bloqueado no puede iniciar sesión
    Given que el usuario está en la página de login
    When ingresa el usuario "locked_out_user" y la contraseña "secret_sauce"
    Then debería ver el mensaje de error de login "Epic sadface: Sorry, this user has been locked out."
