@SauceDemo
@Login
Feature: Inicio de sesión en SauceDemo

  Scenario: El usuario puede iniciar sesión con credenciales válidas
    Given que el usuario está en la página de login
    When ingresa el usuario "standard_user" y la contraseña "secret_sauce"
    Then debería ver la página de productos

  Scenario: El usuario no puede iniciar sesión con credenciales inválidas
    Given que el usuario está en la página de login
    When ingresa el usuario "invalid_user" y la contraseña "wrong_password"
    Then debería ver el mensaje de error de login "Epic sadface: Username and password do not match any user in this service"
