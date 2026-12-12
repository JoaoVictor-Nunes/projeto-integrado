package com.unichristus.projetointegrado.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void enviarCodigoRecuperacao(String destinatario, String codigo) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(destinatario);
        message.setSubject("SIBV - Código para recuperação de senha");
        message.setText("""
                Olá!

                Recebemos uma solicitação para recuperar a senha da sua conta no SIBV.

                Seu código de verificação é: %s

                O código expira em 10 minutos e só pode ser usado uma vez.
                Se você não solicitou essa recuperação, ignore este e-mail.

                SIBV - Sistema Integrado de Biblioteca Virtual
                """.formatted(codigo));

        mailSender.send(message);
    }
    public void enviarCodigoConfirmacaoCadastro(String destinatario, String codigo) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(destinatario);
        message.setSubject("SIBV - Código para confirmar seu cadastro");
        message.setText("""
                Olá!

                Recebemos uma solicitação para criar uma conta no SIBV usando este e-mail.

                Seu código de confirmação é: %s

                O código expira em 10 minutos e só pode ser usado uma vez.
                Se você não solicitou este cadastro, ignore este e-mail.

                SIBV - Sistema Integrado de Biblioteca Virtual
                """.formatted(codigo));

        mailSender.send(message);
    }

    public void enviarLinkConfirmacaoTrocaSenha(String destinatario, String link) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(destinatario);
        message.setSubject("SIBV - Confirme a troca da sua senha");
        message.setText("""
                Olá!

                Recebemos uma solicitação para alterar a senha da sua conta no SIBV.

                A sua senha SÓ será alterada depois que você confirmar clicando no link abaixo:

                %s

                O link expira em 30 minutos e só pode ser usado uma vez.
                Se você não pediu essa alteração, ignore este e-mail: sua senha continua a mesma.
                Recomendamos também trocar sua senha, pois alguém pode ter acesso à sua conta.

                SIBV - Sistema Integrado de Biblioteca Virtual
                """.formatted(link));

        mailSender.send(message);
    }

    public void enviarLinkConfirmacaoTrocaEmail(String novoEmail, String link) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(novoEmail);
        message.setSubject("SIBV - Confirme seu novo e-mail");
        message.setText("""
                Olá!

                Recebemos uma solicitação para usar este e-mail na sua conta do SIBV.

                O e-mail da conta SÓ será alterado depois que você confirmar clicando no link abaixo:

                %s

                O link expira em 30 minutos e só pode ser usado uma vez.
                Se você não pediu essa alteração, ignore este e-mail.

                SIBV - Sistema Integrado de Biblioteca Virtual
                """.formatted(link));

        mailSender.send(message);
    }

    public void enviarAvisoTrocaEmail(String emailAtual, String novoEmail) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(emailAtual);
        message.setSubject("SIBV - Pedido de troca do e-mail da sua conta");
        message.setText("""
                Olá!

                Foi pedida a troca do e-mail da sua conta no SIBV para: %s

                A troca só acontece se o novo endereço for confirmado pelo link enviado a ele.
                Se não foi você, troque sua senha imediatamente: alguém pode ter acesso à sua conta.

                SIBV - Sistema Integrado de Biblioteca Virtual
                """.formatted(novoEmail));

        mailSender.send(message);
    }
}
