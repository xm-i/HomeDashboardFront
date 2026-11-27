properties([
  disableConcurrentBuilds(),
  pipelineTriggers([githubPush()])
])

node {
  try{
    stage('CheckOut'){
      checkout([$class: 'GitSCM', branches: [[name: '*/master']], doGenerateSubmoduleConfigurations: false, extensions: [[$class: 'SubmoduleOption', disableSubmodules: false, parentCredentials: false, recursiveSubmodules: true, reference: '', trackingSubmodules: false]], submoduleCfg: [], userRemoteConfigs: [[url: 'https://github.com/xm-i/HomeDashboardFront']]])
    }

    stage('npm install') {
      nodejs('node21') {
        sh 'npm -prefix ./ install --force'
      }
    }
    stage('Build'){
      nodejs('node21') {
        sh 'npm -prefix ./ run build'
      }
    }

    withCredentials( \
        bindings: [sshUserPrivateKey( \
          credentialsId: '02c7532f-3df9-4393-bddb-eca365b6fef9', \
          keyFileVariable: 'SSH_KEY')]) {
      stage('Deploy'){
          sh 'scp -pr -i ${SSH_KEY} ./dist/* root@home.internal:/var/www/html/dashboard'
      }
    }

    stage('Notify Slack'){
      slackSend(
        color: 'good',
        message: "ダッシュボード(Front)のデプロイが完了しました。"
      )
    }
  }catch( Exception e ) {
      slackSend(
        color: 'danger',
        message: "ダッシュボード(Front)のデプロイに失敗しました。"
      )
      throw e
  }
}
